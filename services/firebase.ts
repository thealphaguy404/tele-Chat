import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged, 
  updateProfile,
  User 
} from "firebase/auth";
import { 
  getDatabase, 
  ref, 
  push, 
  onValue, 
  serverTimestamp, 
  off, 
  DataSnapshot,
  set,
  get,
  query,
  orderByChild,
  equalTo,
  limitToFirst,
  update
} from "firebase/database";
import { UserProfile, ChatGroup, Message, MessageStatus } from "../types";

// --- Configuration Check ---

const getEnv = (key: string) => {
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[`VITE_${key}`]) {
      // @ts-ignore
      return import.meta.env[`VITE_${key}`];
    }
  } catch (e) {}
  try {
    if (typeof process !== 'undefined' && process.env) {
      return process.env[`REACT_APP_${key}`] || process.env[key] || '';
    }
  } catch (e) {}
  return '';
};

const firebaseConfig = {
  apiKey: getEnv("FIREBASE_API_KEY"),
  authDomain: getEnv("FIREBASE_AUTH_DOMAIN"),
  databaseURL: getEnv("FIREBASE_DATABASE_URL"),
  projectId: getEnv("FIREBASE_PROJECT_ID"),
  storageBucket: getEnv("FIREBASE_STORAGE_BUCKET"),
  messagingSenderId: getEnv("FIREBASE_MESSAGING_SENDER_ID"),
  appId: getEnv("FIREBASE_APP_ID")
};

// Determine if we should use Real Firebase or Mock
export const isMockMode = !firebaseConfig.apiKey;

let app: FirebaseApp | undefined;
let auth: any;
let db: any;

if (!isMockMode) {
  try {
    if (!getApps().length) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApps()[0];
    }
    auth = getAuth(app);
    db = getDatabase(app);
  } catch (e) {
    console.error("Firebase init failed, falling back to mock:", e);
  }
} else {
  console.warn("⚠️ TeleChat is running in DEMO MODE (No Backend Configured) ⚠️");
}

// --- Mock Data Service (for Demo Mode) ---

class MockService {
  private users: Record<string, UserProfile> = {};
  private groups: ChatGroup[] = [];
  private messages: Record<string, Message[]> = {};
  public currentUser: UserProfile | null = null;
  private authListeners: ((user: UserProfile | null) => void)[] = [];
  private groupListeners: ((groups: ChatGroup[]) => void)[] = [];
  private messageListeners: Record<string, ((messages: Message[]) => void)[]> = {};

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const storedUsers = localStorage.getItem('telechat_users');
      const storedGroups = localStorage.getItem('telechat_groups');
      const storedMsgs = localStorage.getItem('telechat_msgs');
      const storedSession = localStorage.getItem('telechat_session');

      if (storedUsers) this.users = JSON.parse(storedUsers);
      if (storedGroups) this.groups = JSON.parse(storedGroups);
      if (storedMsgs) this.messages = JSON.parse(storedMsgs);
      if (storedSession) this.currentUser = JSON.parse(storedSession);
      
      if (this.groups.length === 0) {
        const sysUser: UserProfile = { uid: '10000000', email: 'system@telechat.app', displayName: 'System' };
        if (!this.users['10000000']) this.users['10000000'] = sysUser;
        this.createGroup('Welcome Lounge', sysUser);
      }
    } catch (e) {
      console.error("Error loading mock data", e);
    }
  }

  private save() {
    localStorage.setItem('telechat_users', JSON.stringify(this.users));
    localStorage.setItem('telechat_groups', JSON.stringify(this.groups));
    localStorage.setItem('telechat_msgs', JSON.stringify(this.messages));
    if (this.currentUser) {
      localStorage.setItem('telechat_session', JSON.stringify(this.currentUser));
    } else {
      localStorage.removeItem('telechat_session');
    }
    this.notifyGroups();
  }

  // Auth Methods
  async login(email: string, pass: string) {
    await this.delay();
    const user = Object.values(this.users).find(u => u.email === email);
    if (!user) throw { code: 'auth/invalid-credential', message: 'User not found' };
    this.currentUser = user;
    this.save();
    this.notifyAuth();
    return { user: { uid: user.uid, email: user.email, displayName: user.displayName } };
  }

  async register(email: string, pass: string, name: string) {
    await this.delay();
    if (Object.values(this.users).some(u => u.email === email)) {
      throw { code: 'auth/email-already-in-use', message: 'Email in use' };
    }
    let uid = Math.floor(10000000 + Math.random() * 90000000).toString();
    while (this.users[uid]) {
      uid = Math.floor(10000000 + Math.random() * 90000000).toString();
    }

    const newUser: UserProfile = { uid, email, displayName: name };
    this.users[uid] = newUser;
    this.currentUser = newUser;
    this.save();
    this.notifyAuth();
    return { user: { uid, email, displayName: name } };
  }

  async logout() {
    this.currentUser = null;
    this.save();
    this.notifyAuth();
  }
  
  async updateUserProfile(uid: string, updates: { displayName?: string }) {
    await this.delay();
    const user = this.users[uid];
    if (user) {
      if (updates.displayName) user.displayName = updates.displayName;
      this.users[uid] = user;
      if (this.currentUser && this.currentUser.uid === uid) {
        this.currentUser = user;
      }
      this.save();
      this.notifyAuth();
    }
  }
  
  getUser(uid: string) {
    return this.users[uid] || null;
  }

  onAuthStateChange(cb: (user: UserProfile | null) => void) {
    this.authListeners.push(cb);
    setTimeout(() => cb(this.currentUser), 10);
    return () => {
      this.authListeners = this.authListeners.filter(l => l !== cb);
    };
  }

  private notifyAuth() {
    this.authListeners.forEach(cb => cb(this.currentUser));
  }

  // Group Methods
  async createGroup(name: string, user: UserProfile) {
    await this.delay();
    const newGroup: ChatGroup = {
      id: 'group_' + Math.random().toString(36).substr(2, 9),
      name,
      createdBy: user.uid,
      createdAt: Date.now(),
      lastMessage: 'Group created',
      lastMessageTime: Date.now()
    };
    this.groups.push(newGroup);
    this.save();
    return newGroup.id;
  }

  subscribeToGroups(cb: (groups: ChatGroup[]) => void) {
    this.groupListeners.push(cb);
    setTimeout(() => cb(this.sortGroups(this.groups)), 10);
    return () => {
      this.groupListeners = this.groupListeners.filter(l => l !== cb);
    };
  }

  private notifyGroups() {
    const sorted = this.sortGroups(this.groups);
    this.groupListeners.forEach(cb => cb(sorted));
  }

  private sortGroups(groups: ChatGroup[]) {
    return [...groups].sort((a, b) => (b.lastMessageTime || 0) - (a.lastMessageTime || 0));
  }

  // Message Methods
  async sendMessage(groupId: string, text: string, user: UserProfile) {
    await this.delay();
    const msg: Message = {
      id: 'msg_' + Math.random().toString(36).substr(2, 9),
      text,
      senderId: user.uid,
      senderName: user.displayName || 'Unknown',
      timestamp: Date.now(),
      status: 'sent'
    };
    
    if (!this.messages[groupId]) this.messages[groupId] = [];
    this.messages[groupId].push(msg);

    const group = this.groups.find(g => g.id === groupId);
    if (group) {
      group.lastMessage = text;
      group.lastMessageTime = msg.timestamp;
    }
    
    this.save();
    this.notifyMessages(groupId);
  }

  async updateMessageStatus(groupId: string, messageId: string, status: MessageStatus) {
    // Intentionally no delay for snappy UI updates in mock
    const groupMsgs = this.messages[groupId];
    if (groupMsgs) {
      const msg = groupMsgs.find(m => m.id === messageId);
      if (msg && msg.status !== status) {
        msg.status = status;
        this.save();
        this.notifyMessages(groupId);
      }
    }
  }

  subscribeToMessages(groupId: string, cb: (msgs: Message[]) => void) {
    if (!this.messageListeners[groupId]) this.messageListeners[groupId] = [];
    this.messageListeners[groupId].push(cb);
    setTimeout(() => cb(this.messages[groupId] || []), 10);
    return () => {
      this.messageListeners[groupId] = this.messageListeners[groupId].filter(l => l !== cb);
    };
  }

  private notifyMessages(groupId: string) {
    if (this.messageListeners[groupId]) {
      const msgs = this.messages[groupId] || [];
      this.messageListeners[groupId].forEach(cb => cb(msgs));
    }
  }

  private delay() {
    return new Promise(resolve => setTimeout(resolve, 300));
  }
}

const mockService = new MockService();

// --- Exported Wrappers ---

export const login = async (email: string, pass: string) => {
  if (isMockMode) return mockService.login(email, pass);
  return await signInWithEmailAndPassword(auth, email, pass);
};

export const register = async (email: string, pass: string, name: string) => {
  if (isMockMode) return mockService.register(email, pass, name);
  
  const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
  if (userCredential.user) {
    const shareId = Math.floor(10000000 + Math.random() * 90000000).toString();
    await updateProfile(userCredential.user, { displayName: name });
    const userRef = ref(db, `users/${userCredential.user.uid}`);
    await set(userRef, {
      username: name,
      email: email,
      uid: userCredential.user.uid,
      shareId: shareId
    });
  }
  return userCredential;
};

export const logout = () => {
  if (isMockMode) return mockService.logout();
  return firebaseSignOut(auth);
};

export const updateUser = async (displayName: string) => {
  if (isMockMode) {
    if (!mockService.currentUser) throw new Error("No user logged in");
    return mockService.updateUserProfile(mockService.currentUser.uid, { displayName });
  }

  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName });
    const userRef = ref(db, `users/${auth.currentUser.uid}/username`);
    await set(userRef, displayName);
  }
};

export const findUserByUid = async (searchId: string): Promise<UserProfile | null> => {
  if (isMockMode) return mockService.getUser(searchId);

  try {
    const usersRef = ref(db, 'users');
    const q = query(usersRef, orderByChild('shareId'), equalTo(searchId), limitToFirst(1));
    const querySnapshot = await get(q);

    if (querySnapshot.exists()) {
      const data = Object.values(querySnapshot.val())[0] as any;
      return {
        uid: data.uid,
        email: data.email,
        displayName: data.username || data.displayName,
        shareId: data.shareId,
        photoURL: null
      };
    }

    const userSnapshot = await get(ref(db, `users/${searchId}`));
    if (userSnapshot.exists()) {
      const data = userSnapshot.val();
      return {
        uid: data.uid,
        email: data.email,
        displayName: data.username || data.displayName,
        shareId: data.shareId,
        photoURL: null
      };
    }
  } catch (e) {
    console.error("Error fetching user:", e);
  }
  return null;
};

export const onAuthStateChange = (callback: (user: UserProfile | null) => void) => {
  if (isMockMode) return mockService.onAuthStateChange(callback);
  
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      let shareId = undefined;
      try {
        const snap = await get(ref(db, `users/${user.uid}/shareId`));
        if (snap.exists()) shareId = snap.val();
      } catch (e) {
        console.warn("Failed to fetch user metadata", e);
      }

      callback({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        shareId: shareId
      });
    } else {
      callback(null);
    }
  });
};

export const createGroup = async (name: string, user: UserProfile) => {
  if (isMockMode) return mockService.createGroup(name, user);
  
  const groupsRef = ref(db, 'groups');
  const newGroupRef = push(groupsRef);
  const groupData = {
    id: newGroupRef.key,
    name,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
    lastMessage: 'Group created',
    lastMessageTime: serverTimestamp()
  };
  await set(newGroupRef, groupData);
  return newGroupRef.key;
};

export const subscribeToGroups = (callback: (groups: ChatGroup[]) => void) => {
  if (isMockMode) return mockService.subscribeToGroups(callback);
  
  const groupsRef = ref(db, 'groups');
  const listener = onValue(groupsRef, (snapshot: DataSnapshot) => {
    const data = snapshot.val();
    if (data) {
      const groupList: ChatGroup[] = Object.values(data);
      groupList.sort((a, b) => (b.lastMessageTime || 0) - (a.lastMessageTime || 0));
      callback(groupList);
    } else {
      callback([]);
    }
  });
  return () => off(groupsRef, 'value', listener);
};

export const sendMessage = async (groupId: string, text: string, user: UserProfile) => {
  if (isMockMode) return mockService.sendMessage(groupId, text, user);
  
  const messagesRef = ref(db, `messages/${groupId}`);
  const newMessageRef = push(messagesRef);
  await set(newMessageRef, {
    text,
    senderId: user.uid,
    senderName: user.displayName || 'Unknown',
    timestamp: serverTimestamp(),
    status: 'sent' // Default status when reaching server
  });

  const lastMsgRef = ref(db, `groups/${groupId}/lastMessage`);
  const lastTimeRef = ref(db, `groups/${groupId}/lastMessageTime`);
  set(lastMsgRef, text);
  set(lastTimeRef, serverTimestamp());
};

export const updateMessageStatus = async (groupId: string, messageId: string, status: MessageStatus) => {
  if (isMockMode) return mockService.updateMessageStatus(groupId, messageId, status);
  
  const msgRef = ref(db, `messages/${groupId}/${messageId}`);
  await update(msgRef, { status });
};

export const subscribeToMessages = (groupId: string, callback: (messages: Message[]) => void) => {
  if (isMockMode) return mockService.subscribeToMessages(groupId, callback);
  
  const messagesRef = ref(db, `messages/${groupId}`);
  const listener = onValue(messagesRef, (snapshot: DataSnapshot) => {
    const data = snapshot.val();
    if (data) {
      const msgList: Message[] = Object.keys(data).map(key => ({
        id: key,
        ...data[key]
      }));
      msgList.sort((a, b) => a.timestamp - b.timestamp);
      callback(msgList);
    } else {
      callback([]);
    }
  });
  return () => off(messagesRef, 'value', listener);
};