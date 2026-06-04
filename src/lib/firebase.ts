import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth as getRealAuth, 
  signInWithEmailAndPassword as realSignIn, 
  createUserWithEmailAndPassword as realCreateUser,
  signOut as realSignOut,
  onAuthStateChanged as realOnAuthStateChanged
} from "firebase/auth";
import { 
  getFirestore as getRealFirestore,
  doc as realDoc,
  collection as realCollection,
  setDoc as realSetDoc,
  addDoc as realAddDoc,
  getDoc as realGetDoc,
  getDocs as realGetDocs,
  updateDoc as realUpdateDoc,
  deleteDoc as realDeleteDoc,
  onSnapshot as realOnSnapshot,
  query as realQuery,
  where as realWhere,
  orderBy as realOrderBy,
  limit as realLimit
} from "firebase/firestore";

// Firebase Config check
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

const isRealFirebase = !!(
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== "undefined" && 
  firebaseConfig.apiKey !== ""
);

let app: any;
let realDb: any;
let realAuth: any;

if (isRealFirebase) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    realDb = getRealFirestore(app);
    realAuth = getRealAuth(app);
    console.log("EA Workspace: Connected to real Firebase successfully.");
  } catch (error) {
    console.error("EA Workspace: Firebase initialization failed, entering mock mode.", error);
  }
} else {
  console.log("EA Workspace: Running in Mock Sandbox mode (local storage + broadcast channel).");
}

// -------------------------------------------------------------
// MOCK DATABASE & AUTH IMPLEMENTATION
// -------------------------------------------------------------

interface MockUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  workspaceName?: string;
  role?: string;
}

// Global broadcast channel for cross-tab communication
const broadcast = typeof window !== "undefined" ? new BroadcastChannel("ea_meetings_database") : null;

class MockDatabase {
  private store: { [path: string]: any } = {};
  private listeners: { [id: string]: { path: string; isCollection: boolean; callback: (snapshot: any) => void } } = {};
  private static instance: MockDatabase;

  private constructor() {
    if (typeof window !== "undefined") {
      // Load initial history from localStorage
      const historyStr = localStorage.getItem("ea_meetings_history");
      if (historyStr) {
        try {
          const history = JSON.parse(historyStr);
          Object.keys(history).forEach(key => {
            this.store[key] = history[key];
          });
        } catch (e) {
          console.error("Failed to parse history from localStorage", e);
        }
      }

      // Listen to broadcasts from other tabs
      if (broadcast) {
        broadcast.onmessage = (event) => {
          const { type, path, data } = event.data;
          if (type === "WRITE") {
            this.store[path] = data;
            this.triggerListeners(path);
          } else if (type === "DELETE") {
            delete this.store[path];
            this.triggerListeners(path);
          }
        };
      }
    }
  }

  public static getInstance(): MockDatabase {
    if (!MockDatabase.instance) {
      MockDatabase.instance = new MockDatabase();
    }
    return MockDatabase.instance;
  }

  public getDoc(path: string): any {
    return this.store[path] || null;
  }

  public setDoc(path: string, data: any, merge = false): void {
    if (merge && this.store[path]) {
      this.store[path] = { ...this.store[path], ...data };
    } else {
      this.store[path] = data;
    }
    this.persistHistoryIfNeeded(path);
    if (broadcast) {
      broadcast.postMessage({ type: "WRITE", path, data: this.store[path] });
    }
    this.triggerListeners(path);
  }

  public updateDoc(path: string, data: any): void {
    if (this.store[path]) {
      this.store[path] = { ...this.store[path], ...data };
      this.persistHistoryIfNeeded(path);
      if (broadcast) {
        broadcast.postMessage({ type: "WRITE", path, data: this.store[path] });
      }
      this.triggerListeners(path);
    }
  }

  public deleteDoc(path: string): void {
    if (this.store[path]) {
      delete this.store[path];
      this.persistHistoryIfNeeded(path);
      if (broadcast) {
        broadcast.postMessage({ type: "DELETE", path });
      }
      this.triggerListeners(path);
    }
  }

  public getCollection(colPath: string): { id: string; data: any }[] {
    const results: { id: string; data: any }[] = [];
    Object.keys(this.store).forEach(key => {
      // Direct children match: e.g. path = "meetings/meet123" and colPath = "meetings"
      const parts = key.split("/");
      const colParts = colPath.split("/");
      
      let match = true;
      if (parts.length !== colParts.length + 1) {
        match = false;
      } else {
        for (let i = 0; i < colParts.length; i++) {
          if (parts[i] !== colParts[i]) {
            match = false;
            break;
          }
        }
      }
      
      if (match) {
        results.push({ id: parts[parts.length - 1], data: this.store[key] });
      }
    });
    return results;
  }

  public addListener(id: string, path: string, isCollection: boolean, callback: (snapshot: any) => void): void {
    this.listeners[id] = { path, isCollection, callback };
    this.triggerListener(id);
  }

  public removeListener(id: string): void {
    delete this.listeners[id];
  }

  private triggerListeners(changedPath: string): void {
    Object.keys(this.listeners).forEach(id => {
      const listener = this.listeners[id];
      // Trigger if exact document match, or if it is a collection listener and the document belongs to it
      if (listener.isCollection) {
        if (changedPath.startsWith(listener.path + "/")) {
          this.triggerListener(id);
        }
      } else {
        if (changedPath === listener.path) {
          this.triggerListener(id);
        }
      }
    });
  }

  private triggerListener(id: string): void {
    const listener = this.listeners[id];
    if (!listener) return;

    if (listener.isCollection) {
      const items = this.getCollection(listener.path);
      const docs = items.map(item => ({
        id: item.id,
        data: () => item.data,
        exists: () => true
      }));
      listener.callback({
        docs,
        forEach: (cb: any) => docs.forEach(cb),
        empty: docs.length === 0,
        size: docs.length
      });
    } else {
      const data = this.getDoc(listener.path);
      listener.callback({
        id: listener.path.split("/").pop() || "",
        exists: () => data !== null,
        data: () => data
      });
    }
  }

  private persistHistoryIfNeeded(path: string): void {
    // Only persist historical meetings/analytics to localStorage
    if (path.startsWith("meetings/") || path.startsWith("history/") || path.startsWith("analytics/")) {
      // Don't persist real-time RTC signal documents as they clog localStorage
      if (path.includes("/signals") || path.includes("/iceCandidates") || path.includes("/offers") || path.includes("/answers")) {
        return;
      }
      
      const historyStr = localStorage.getItem("ea_meetings_history") || "{}";
      try {
        const history = JSON.parse(historyStr);
        if (this.store[path]) {
          history[path] = this.store[path];
        } else {
          delete history[path];
        }
        localStorage.setItem("ea_meetings_history", JSON.stringify(history));
      } catch (e) {
        console.error(e);
      }
    }
  }
}

class MockAuth {
  private currentUserObj: MockUser | null = null;
  private listeners: ((user: MockUser | null) => void)[] = [];
  private static instance: MockAuth;

  private constructor() {
    if (typeof window !== "undefined") {
      const savedUser = localStorage.getItem("ea_user");
      if (savedUser) {
        try {
          this.currentUserObj = JSON.parse(savedUser);
        } catch {
          this.currentUserObj = null;
        }
      }
    }
  }

  public static getInstance(): MockAuth {
    if (!MockAuth.instance) {
      MockAuth.instance = new MockAuth();
    }
    return MockAuth.instance;
  }

  public get currentUser(): MockUser | null {
    return this.currentUserObj;
  }

  public onAuthStateChanged(callback: (user: MockUser | null) => void): () => void {
    this.listeners.push(callback);
    // Fire immediately
    setTimeout(() => callback(this.currentUserObj), 50);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  public signIn(email: string, password: string): Promise<MockUser> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Authenticate mock credentials
        const usersStr = localStorage.getItem("ea_mock_accounts") || "[]";
        let accounts: MockUser[] = [];
        try {
          accounts = JSON.parse(usersStr);
        } catch {
          accounts = [];
        }

        let user = accounts.find(a => a.email.toLowerCase() === email.toLowerCase());

        if (!user) {
          // If no accounts match, create a default one to make testing effortless
          const cleanEmail = email.toLowerCase();
          const name = email.split("@")[0];
          const displayName = name.charAt(0).toUpperCase() + name.slice(1);
          user = {
            uid: "mock_user_" + Math.random().toString(36).substr(2, 9),
            email: cleanEmail,
            displayName: displayName,
            photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${displayName}`,
            workspaceName: "Encrypted Armour Corp",
            role: "Security Analyst"
          };
          accounts.push(user);
          localStorage.setItem("ea_mock_accounts", JSON.stringify(accounts));
        }

        this.currentUserObj = user;
        localStorage.setItem("ea_user", JSON.stringify(user));
        this.notifyListeners();
        resolve(user);
      }, 500);
    });
  }

  public signUp(email: string, displayName: string, role = "Team Member"): Promise<MockUser> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const user: MockUser = {
          uid: "mock_user_" + Math.random().toString(36).substr(2, 9),
          email: email.toLowerCase(),
          displayName,
          photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${displayName}`,
          workspaceName: "Encrypted Armour Corp",
          role
        };

        const usersStr = localStorage.getItem("ea_mock_accounts") || "[]";
        let accounts: MockUser[] = [];
        try { accounts = JSON.parse(usersStr); } catch { accounts = []; }
        accounts.push(user);
        localStorage.setItem("ea_mock_accounts", JSON.stringify(accounts));

        this.currentUserObj = user;
        localStorage.setItem("ea_user", JSON.stringify(user));
        this.notifyListeners();
        resolve(user);
      }, 500);
    });
  }

  public signOut(): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        this.currentUserObj = null;
        localStorage.removeItem("ea_user");
        this.notifyListeners();
        resolve();
      }, 200);
    });
  }

  private notifyListeners() {
    this.listeners.forEach(cb => cb(this.currentUserObj));
  }
}

// -------------------------------------------------------------
// ADAPTER EXPORTS (INTERCHANGABLE CLIENT API)
// -------------------------------------------------------------

export const db = isRealFirebase ? realDb : {};
export const auth = isRealFirebase ? realAuth : {};

export function doc(dbRef: any, colName: string, ...pathSegments: string[]) {
  if (isRealFirebase) {
    return realDoc(realDb, colName, ...pathSegments);
  }
  return {
    type: "document",
    path: [colName, ...pathSegments].join("/"),
    id: pathSegments.length > 0 ? pathSegments[pathSegments.length - 1] : colName.split("/").pop() || ""
  };
}

export function collection(dbRef: any, colName: string, ...pathSegments: string[]) {
  if (isRealFirebase) {
    return realCollection(realDb, colName, ...pathSegments);
  }
  return {
    type: "collection",
    path: [colName, ...pathSegments].join("/")
  };
}

export async function setDoc(docRef: any, data: any, options?: { merge?: boolean }) {
  if (isRealFirebase) {
    if (options) {
      return await realSetDoc(docRef, data, options);
    }
    return await realSetDoc(docRef, data);
  }
  MockDatabase.getInstance().setDoc(docRef.path, data, options?.merge);
  return docRef;
}

export async function addDoc(collectionRef: any, data: any) {
  if (isRealFirebase) {
    return await realAddDoc(collectionRef, data);
  }
  const generatedId = Math.random().toString(36).substr(2, 9);
  const docPath = collectionRef.path + "/" + generatedId;
  MockDatabase.getInstance().setDoc(docPath, data);
  return { id: generatedId, path: docPath };
}

export async function updateDoc(docRef: any, data: any) {
  if (isRealFirebase) {
    return await realUpdateDoc(docRef, data);
  }
  MockDatabase.getInstance().updateDoc(docRef.path, data);
  return docRef;
}

export async function getDoc(docRef: any) {
  if (isRealFirebase) {
    return await realGetDoc(docRef);
  }
  const data = MockDatabase.getInstance().getDoc(docRef.path);
  return {
    id: docRef.id,
    exists: () => data !== null,
    data: () => data
  };
}

export async function getDocs(queryRef: any) {
  if (isRealFirebase) {
    return await realGetDocs(queryRef);
  }
  
  // Basic query support for mock collections
  let items = MockDatabase.getInstance().getCollection(queryRef.path);
  
  // Implement filters if constraints exist on queryRef
  if (queryRef.filters && queryRef.filters.length > 0) {
    queryRef.filters.forEach((filter: any) => {
      const { field, op, val } = filter;
      items = items.filter(item => {
        const itemVal = item.data[field];
        if (op === "==") return itemVal === val;
        if (op === "!=") return itemVal !== val;
        if (op === "array-contains") return Array.isArray(itemVal) && itemVal.includes(val);
        return true;
      });
    });
  }

  // Implement ordering if exists
  if (queryRef.orderField) {
    const { field, dir } = queryRef;
    items.sort((a, b) => {
      const valA = a.data[field];
      const valB = b.data[field];
      if (valA === valB) return 0;
      if (dir === "desc") {
        return valA < valB ? 1 : -1;
      }
      return valA > valB ? 1 : -1;
    });
  }

  // Implement limit
  if (typeof queryRef.limitCount === "number") {
    items = items.slice(0, queryRef.limitCount);
  }

  const docs = items.map(item => ({
    id: item.id,
    data: () => item.data,
    exists: () => true
  }));

  return {
    docs,
    forEach: (cb: any) => docs.forEach(cb),
    empty: docs.length === 0,
    size: docs.length
  };
}

export async function deleteDoc(docRef: any) {
  if (isRealFirebase) {
    return await realDeleteDoc(docRef);
  }
  MockDatabase.getInstance().deleteDoc(docRef.path);
}

export function onSnapshot(ref: any, callback: (snapshot: any) => void) {
  if (isRealFirebase) {
    return realOnSnapshot(ref, callback);
  }

  const listenerId = Math.random().toString(36).substr(2, 9);
  const isCollection = ref.type === "collection" || ref.type === "query";
  const path = ref.path;

  MockDatabase.getInstance().addListener(listenerId, path, isCollection, callback);
  return () => {
    MockDatabase.getInstance().removeListener(listenerId);
  };
}

export function query(collectionRef: any, ...queryConstraints: any[]) {
  if (isRealFirebase) {
    return realQuery(collectionRef, ...queryConstraints);
  }

  // Build simulated query ref
  const q = {
    type: "query",
    path: collectionRef.path,
    filters: [] as any[],
    orderField: null as string | null,
    orderDir: "asc" as "asc" | "desc",
    limitCount: null as number | null
  };

  queryConstraints.forEach(constraint => {
    if (constraint.type === "where") {
      q.filters.push(constraint.payload);
    } else if (constraint.type === "orderBy") {
      q.orderField = constraint.payload.field;
      q.orderDir = constraint.payload.dir;
    } else if (constraint.type === "limit") {
      q.limitCount = constraint.payload;
    }
  });

  return q;
}

export function where(field: string, opStr: string, value: any) {
  if (isRealFirebase) {
    return realWhere(field, opStr as any, value);
  }
  return {
    type: "where",
    payload: { field, op: opStr, val: value }
  };
}

export function orderBy(field: string, directionStr: "asc" | "desc" = "asc") {
  if (isRealFirebase) {
    return realOrderBy(field, directionStr);
  }
  return {
    type: "orderBy",
    payload: { field, dir: directionStr }
  };
}

export function limit(value: number) {
  if (isRealFirebase) {
    return realLimit(value);
  }
  return {
    type: "limit",
    payload: value
  };
}

// -------------------------------------------------------------
// AUTH ADAPTERS
// -------------------------------------------------------------

export function onAuthStateChanged(authInstance: any, callback: (user: any) => void) {
  if (isRealFirebase) {
    return realOnAuthStateChanged(realAuth, callback);
  }
  return MockAuth.getInstance().onAuthStateChanged(callback);
}

export async function signInWithEmailAndPassword(authInstance: any, email: string, password: string): Promise<any> {
  if (isRealFirebase) {
    return await realSignIn(realAuth, email, password);
  }
  const user = await MockAuth.getInstance().signIn(email, password);
  return { user };
}

export async function createUserWithEmailAndPassword(authInstance: any, email: string, password: string): Promise<any> {
  if (isRealFirebase) {
    // In our simplified interface, we use create auth then set username.
    return await realCreateUser(realAuth, email, password);
  }
  const name = email.split("@")[0];
  const user = await MockAuth.getInstance().signUp(email, name.charAt(0).toUpperCase() + name.slice(1));
  return { user };
}

export async function signUpCustom(email: string, displayName: string, role: string): Promise<any> {
  if (isRealFirebase) {
    // Not directly mapped since Firebase sign up only takes email/pw. We mock it or handle sign up first.
    throw new Error("signUpCustom only supported in Sandbox Mode. Use standard email registration for production.");
  }
  const user = await MockAuth.getInstance().signUp(email, displayName, role);
  return { user };
}

export async function signOut(authInstance: any): Promise<void> {
  if (isRealFirebase) {
    return await realSignOut(realAuth);
  }
  return await MockAuth.getInstance().signOut();
}
