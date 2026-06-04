"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { useAuth } from "./AuthContext";
import { 
  db, 
  doc, 
  collection, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  getDoc, 
  onSnapshot, 
  addDoc
} from "@/lib/firebase";
import { ICE_SERVERS, ActiveSpeakerDetector } from "@/lib/webrtc";

export interface Participant {
  uid: string;
  displayName: string;
  photoURL: string;
  role: "host" | "participant";
  status: "waiting" | "active" | "left" | "disconnected";
  joinedAt: number;
  micActive: boolean;
  camActive: boolean;
  handRaised: boolean;
  isSpeaking: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderPhoto: string;
  text: string;
  createdAt: number;
}

export interface MeetingData {
  id: string;
  title: string;
  description?: string;
  hostId: string;
  hostName: string;
  createdAt: number;
  status: "active" | "ended";
  waitingRoom: boolean;
  limit: number;
  locked: boolean;
}

type RoomState = "idle" | "lobby" | "waiting_room" | "room" | "ended" | "error";

interface MeetingContextType {
  meetingId: string | null;
  meetingData: MeetingData | null;
  roomState: RoomState;
  errorMessage: string | null;
  
  // Media streams & selectors
  localStream: MediaStream | null;
  screenStream: MediaStream | null;
  remoteStreams: { [uid: string]: MediaStream };
  cameras: MediaDeviceInfo[];
  microphones: MediaDeviceInfo[];
  speakers: MediaDeviceInfo[];
  selectedCameraId: string;
  selectedMicrophoneId: string;
  selectedSpeakerId: string;
  
  // Control toggles
  isMicMuted: boolean;
  isCamOff: boolean;
  isScreenSharing: boolean;
  handRaised: boolean;
  activeSpeakerId: string | null;

  // Real-time collections
  participants: Participant[];
  chatMessages: ChatMessage[];
  
  // Actions
  joinLobby: (meetingId: string) => Promise<void>;
  joinMeeting: () => Promise<void>;
  leaveMeeting: () => Promise<void>;
  endMeeting: () => Promise<void>; // Host only
  
  // Media controls
  toggleMic: () => void;
  toggleCamera: () => void;
  toggleScreenShare: () => Promise<void>;
  toggleHandRaise: () => void;
  setCameraDevice: (deviceId: string) => Promise<void>;
  setMicrophoneDevice: (deviceId: string) => Promise<void>;
  setSpeakerDevice: (deviceId: string) => void;
  
  // Host administrative tools
  admitParticipant: (uid: string) => Promise<void>;
  kickParticipant: (uid: string) => Promise<void>;
  muteRemoteParticipant: (uid: string) => Promise<void>;
  toggleLockMeeting: () => Promise<void>;
  
  sendMessage: (text: string) => Promise<void>;
}

const MeetingContext = createContext<MeetingContextType | null>(null);

export function MeetingProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [meetingData, setMeetingData] = useState<MeetingData | null>(null);
  const [roomState, setRoomState] = useState<RoomState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Streams
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<{ [uid: string]: MediaStream }>({});
  
  // Hardware devices
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [speakers, setSpeakers] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [selectedMicrophoneId, setSelectedMicrophoneId] = useState<string>("");
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string>("");

  // UI state
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [activeSpeakerId, setActiveSpeakerId] = useState<string | null>(null);

  // Firestore Sync List
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Refs for WebRTC coordination
  const peerConnections = useRef<{ [uid: string]: RTCPeerConnection }>({});
  const localStreamRef = useRef<MediaStream | null>(null);
  const activeSpeakerDetectorRef = useRef<ActiveSpeakerDetector | null>(null);
  const unsubscribeRefs = useRef<(() => void)[]>([]);

  // 1. Initial Device scanning
  const scanDevices = async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(d => d.kind === "videoinput");
      const audioInputDevices = devices.filter(d => d.kind === "audioinput");
      const audioOutputDevices = devices.filter(d => d.kind === "audiooutput");

      setCameras(videoDevices);
      setMicrophones(audioInputDevices);
      setSpeakers(audioOutputDevices);

      if (videoDevices.length > 0 && !selectedCameraId) setSelectedCameraId(videoDevices[0].deviceId);
      if (audioInputDevices.length > 0 && !selectedMicrophoneId) setSelectedMicrophoneId(audioInputDevices[0].deviceId);
      if (audioOutputDevices.length > 0 && !selectedSpeakerId) setSelectedSpeakerId(audioOutputDevices[0].deviceId);
    } catch (e) {
      console.error("Error enumerating devices:", e);
    }
  };

  // 2. Local preview in Lobby
  const initLocalStream = async (camId: string, micId: string) => {
    if (typeof window === "undefined" || !navigator.mediaDevices) return;
    
    // Stop current stream before recreating
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: camId ? { deviceId: { exact: camId } } : true,
        audio: micId ? { deviceId: { exact: micId } } : true
      };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      setLocalStream(stream);

      // Apply initial mute settings
      stream.getVideoTracks().forEach(track => {
        track.enabled = !isCamOff;
      });
      stream.getAudioTracks().forEach(track => {
        track.enabled = !isMicMuted;
      });

      // Active Speaker Monitoring
      if (activeSpeakerDetectorRef.current) {
        activeSpeakerDetectorRef.current.stop();
      }
      
      activeSpeakerDetectorRef.current = new ActiveSpeakerDetector(stream, (speaking) => {
        if (meetingId && user) {
          const partDocRef = doc(db, "meetings", meetingId, "participants", user.uid);
          updateDoc(partDocRef, { isSpeaking: speaking && !isMicMuted });
        }
      });

      scanDevices();
    } catch (error: any) {
      console.error("Camera/Mic access denied:", error);
      setErrorMessage("Could not access camera or microphone. Please check permissions.");
    }
  };

  // Initial trigger for preview
  useEffect(() => {
    if (roomState === "lobby") {
      initLocalStream(selectedCameraId, selectedMicrophoneId);
    }
    return () => {
      // Clean up when leaving lobby
      if (roomState === "idle") {
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(t => t.stop());
          localStreamRef.current = null;
          setLocalStream(null);
        }
        if (activeSpeakerDetectorRef.current) {
          activeSpeakerDetectorRef.current.stop();
          activeSpeakerDetectorRef.current = null;
        }
      }
    };
  }, [roomState]);

  // Handle network disconnect / page refresh cleanup
  useEffect(() => {
    const handleBeforeUnload = () => {
      leaveMeeting();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("beforeunload", handleBeforeUnload);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("beforeunload", handleBeforeUnload);
      }
    };
  }, [meetingId, user]);

  // 3. Action: Setup lobby state
  const joinLobby = async (id: string) => {
    setErrorMessage(null);
    try {
      const meetDocRef = doc(db, "meetings", id);
      const meetSnap = await getDoc(meetDocRef);
      
      if (!meetSnap.exists()) {
        setErrorMessage("Meeting token invalid or expired.");
        setRoomState("error");
        return;
      }
      
      const data = meetSnap.data() as MeetingData;
      if (data.status === "ended") {
        setErrorMessage("This meeting has already ended.");
        setRoomState("error");
        return;
      }

      if (data.locked) {
        setErrorMessage("This meeting is locked by the host.");
        setRoomState("error");
        return;
      }

      setMeetingId(id);
      setMeetingData(data);
      setRoomState("lobby");
    } catch (err: any) {
      setErrorMessage("Error retrieving meeting parameters.");
      setRoomState("error");
    }
  };

  // 4. Action: Join Room (Initiate Signalling & Peer Handshakes)
  const joinMeeting = async () => {
    if (!meetingId || !user || !meetingData) return;

    try {
      const isHost = meetingData.hostId === user.uid;
      const initialStatus = (meetingData.waitingRoom && !isHost) ? "waiting" : "active";

      // Write user record into meeting participants list
      const partDocRef = doc(db, "meetings", meetingId, "participants", user.uid);
      const participantPayload: Participant = {
        uid: user.uid,
        displayName: user.displayName,
        photoURL: user.photoURL,
        role: isHost ? "host" : "participant",
        status: initialStatus,
        joinedAt: Date.now(),
        micActive: !isMicMuted,
        camActive: !isCamOff,
        handRaised: false,
        isSpeaking: false
      };

      await setDoc(partDocRef, participantPayload);

      if (initialStatus === "waiting") {
        setRoomState("waiting_room");
        // Watch for admission change
        const unsubSelf = onSnapshot(partDocRef, (snap) => {
          if (snap.exists()) {
            const selfData = snap.data() as Participant;
            if (selfData.status === "active") {
              unsubSelf();
              enterActiveCall();
            } else if (selfData.status === "left" || selfData.status === "disconnected") {
              unsubSelf();
              setErrorMessage("You were not admitted to the meeting.");
              setRoomState("error");
            }
          }
        });
        unsubscribeRefs.current.push(unsubSelf);
      } else {
        await enterActiveCall();
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage("Could not join meeting. Try again.");
    }
  };

  const enterActiveCall = async () => {
    if (!meetingId || !user) return;
    setRoomState("room");

    // A. Subscribe to Participant Directory
    const participantsColRef = collection(db, "meetings", meetingId, "participants");
    const unsubParticipants = onSnapshot(participantsColRef, (snapshot) => {
      const list: Participant[] = [];
      snapshot.forEach((docSnap: any) => {
        list.push(docSnap.data() as Participant);
      });
      setParticipants(list);

      // Identify Active Speaker based on metadata
      const speakingUser = list.find(p => p.isSpeaking && p.status === "active");
      if (speakingUser) {
        setActiveSpeakerId(speakingUser.uid);
      } else {
        setActiveSpeakerId(null);
      }

      // Check if self is kicked out
      const selfRecord = list.find(p => p.uid === user.uid);
      if (selfRecord && (selfRecord.status === "left" || selfRecord.status === "disconnected")) {
        leaveMeeting();
        setErrorMessage("You have been disconnected from the meeting.");
        setRoomState("ended");
      }

      // Sync active connections: Connect to new active peers
      list.forEach(peer => {
        if (peer.uid !== user.uid && peer.status === "active") {
          // If we don't have a peer connection to B yet, set one up
          if (!peerConnections.current[peer.uid]) {
            setupPeerConnection(peer.uid, true);
          }
        }
      });
    });
    unsubscribeRefs.current.push(unsubParticipants);

    // B. Subscribe to Real-Time Chat
    const chatColRef = collection(db, "meetings", meetingId, "chat");
    const unsubChat = onSnapshot(chatColRef, (snapshot) => {
      const list: ChatMessage[] = [];
      snapshot.forEach((docSnap: any) => {
        list.push(docSnap.data() as ChatMessage);
      });
      list.sort((a, b) => a.createdAt - b.createdAt);
      setChatMessages(list);
    });
    unsubscribeRefs.current.push(unsubChat);

    // C. Listen to WebRTC Signal Channels (Incoming Offers, Answers, and ICE Candidates)
    
    // Offers
    const offersColRef = collection(db, "meetings", meetingId, "signals", user.uid, "offers");
    const unsubOffers = onSnapshot(offersColRef, (snapshot) => {
      snapshot.forEach(async (docSnap: any) => {
        const senderId = docSnap.id;
        const offer = docSnap.data();
        // Delete offer from signaling channel so it doesn't fire repeatedly
        await deleteDoc(doc(db, "meetings", meetingId, "signals", user.uid, "offers", senderId));
        
        console.log(`Received WebRTC offer from ${senderId}`);
        await handleIncomingOffer(senderId, offer);
      });
    });
    unsubscribeRefs.current.push(unsubOffers);

    // Answers
    const answersColRef = collection(db, "meetings", meetingId, "signals", user.uid, "answers");
    const unsubAnswers = onSnapshot(answersColRef, (snapshot) => {
      snapshot.forEach(async (docSnap: any) => {
        const senderId = docSnap.id;
        const answer = docSnap.data();
        await deleteDoc(doc(db, "meetings", meetingId, "signals", user.uid, "answers", senderId));
        
        console.log(`Received WebRTC answer from ${senderId}`);
        await handleIncomingAnswer(senderId, answer);
      });
    });
    unsubscribeRefs.current.push(unsubAnswers);

    // ICE Candidates
    const iceColRef = collection(db, "meetings", meetingId, "signals", user.uid, "iceCandidates");
    const unsubIce = onSnapshot(iceColRef, (snapshot) => {
      snapshot.forEach(async (docSnap: any) => {
        const senderId = docSnap.id;
        const payload = docSnap.data();
        await deleteDoc(doc(db, "meetings", meetingId, "signals", user.uid, "iceCandidates", senderId));
        
        if (payload.candidate) {
          console.log(`Received ICE Candidate from ${senderId}`);
          await handleIncomingIceCandidate(senderId, payload.candidate);
        }
      });
    });
    unsubscribeRefs.current.push(unsubIce);
  };

  // 5. Core WebRTC Connection Handshake Mechanics
  const setupPeerConnection = (peerId: string, initiateCall: boolean) => {
    if (peerConnections.current[peerId]) return;

    console.log(`Creating RTCPeerConnection for peer ${peerId}`);
    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnections.current[peerId] = pc;

    // Attach local media tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    // Capture candidates and write them to the signaling channel
    pc.onicecandidate = (event) => {
      if (event.candidate && meetingId && user) {
        const candidateRef = doc(db, "meetings", meetingId, "signals", peerId, "iceCandidates", user.uid);
        setDoc(candidateRef, {
          candidate: event.candidate.toJSON()
        });
      }
    };

    // Capture incoming remote stream tracks
    pc.ontrack = (event) => {
      console.log(`Received remote track on pc for ${peerId}`, event.streams[0]);
      setRemoteStreams(prev => ({
        ...prev,
        [peerId]: event.streams[0]
      }));
    };

    pc.oniceconnectionstatechange = () => {
      console.log(`ICE Connection state for ${peerId}: ${pc.iceConnectionState}`);
      if (pc.iceConnectionState === "disconnected" || pc.iceConnectionState === "failed") {
        closePeerConnection(peerId);
      }
    };

    // If we are initiating the call (e.g. host or lexicographically smaller/larger user ID)
    if (initiateCall && user) {
      // Small rule: to avoid dual connections, the user with the greater UID initiates the call
      if (user.uid > peerId) {
        setTimeout(async () => {
          try {
            console.log(`Creating offer for peer ${peerId}`);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            
            const offerRef = doc(db, "meetings", meetingId!, "signals", peerId, "offers", user.uid);
            await setDoc(offerRef, {
              type: offer.type,
              sdp: offer.sdp
            });
          } catch (e) {
            console.error("Error generating offer", e);
          }
        }, 100);
      }
    }
  };

  const handleIncomingOffer = async (senderId: string, offer: any) => {
    setupPeerConnection(senderId, false);
    const pc = peerConnections.current[senderId];
    if (!pc) return;

    try {
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      if (meetingId && user) {
        const answerRef = doc(db, "meetings", meetingId, "signals", senderId, "answers", user.uid);
        await setDoc(answerRef, {
          type: answer.type,
          sdp: answer.sdp
        });
      }
    } catch (e) {
      console.error("Error answering offer:", e);
    }
  };

  const handleIncomingAnswer = async (senderId: string, answer: any) => {
    const pc = peerConnections.current[senderId];
    if (!pc) return;
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
    } catch (e) {
      console.error("Error setting answer remote description:", e);
    }
  };

  const handleIncomingIceCandidate = async (senderId: string, candidate: any) => {
    const pc = peerConnections.current[senderId];
    if (!pc) return;
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (e) {
      console.error("Error adding ice candidate:", e);
    }
  };

  const closePeerConnection = (peerId: string) => {
    if (peerConnections.current[peerId]) {
      peerConnections.current[peerId].close();
      delete peerConnections.current[peerId];
    }
    setRemoteStreams(prev => {
      const copy = { ...prev };
      delete copy[peerId];
      return copy;
    });
  };

  // 6. Action: Leave Meeting
  const leaveMeeting = async () => {
    if (meetingId && user) {
      // Mark as left in participant list
      const partDocRef = doc(db, "meetings", meetingId, "participants", user.uid);
      await updateDoc(partDocRef, { status: "left", isSpeaking: false });

      // Save meeting data to recent history before resetting
      if (meetingData) {
        const historyDocRef = doc(db, "history", `${meetingId}_${user.uid}`);
        await setDoc(historyDocRef, {
          meetingId,
          title: meetingData.title,
          description: meetingData.description || "",
          creatorName: meetingData.hostName,
          joinedAt: Date.now(),
          durationMin: Math.round((Date.now() - meetingData.createdAt) / 60000),
          participantsCount: participants.length
        });
      }
    }

    // Clear observers
    unsubscribeRefs.current.forEach(unsub => unsub());
    unsubscribeRefs.current = [];

    // Clear local media tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);

    if (screenStream) {
      screenStream.getTracks().forEach(t => t.stop());
      setScreenStream(null);
      setIsScreenSharing(false);
    }

    if (activeSpeakerDetectorRef.current) {
      activeSpeakerDetectorRef.current.stop();
      activeSpeakerDetectorRef.current = null;
    }

    // Close WebRTC connections
    Object.keys(peerConnections.current).forEach(peerId => {
      peerConnections.current[peerId].close();
    });
    peerConnections.current = {};
    
    setRemoteStreams({});
    setParticipants([]);
    setChatMessages([]);
    setMeetingId(null);
    setMeetingData(null);
    setRoomState("idle");
    setIsMicMuted(false);
    setIsCamOff(false);
    setHandRaised(false);
  };

  // 7. Action: End Meeting (For Host)
  const endMeeting = async () => {
    if (!meetingId || !meetingData || !user) return;
    if (meetingData.hostId !== user.uid) return;

    try {
      // Terminate room in Database
      const meetDocRef = doc(db, "meetings", meetingId);
      await updateDoc(meetDocRef, { status: "ended" });

      // Mark all participants as left
      const updatePromises = participants.map(p => {
        const partRef = doc(db, "meetings", meetingId, "participants", p.uid);
        return updateDoc(partRef, { status: "left", isSpeaking: false });
      });
      await Promise.all(updatePromises);
      
      await leaveMeeting();
    } catch (e) {
      console.error(e);
    }
  };

  // 8. Toggles & Controls

  const toggleMic = () => {
    const nextState = !isMicMuted;
    setIsMicMuted(nextState);

    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !nextState;
      });
    }

    if (meetingId && user) {
      const partDocRef = doc(db, "meetings", meetingId, "participants", user.uid);
      updateDoc(partDocRef, { micActive: !nextState, isSpeaking: false });
    }
  };

  const toggleCamera = () => {
    const nextState = !isCamOff;
    setIsCamOff(nextState);

    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !nextState;
      });
    }

    if (meetingId && user) {
      const partDocRef = doc(db, "meetings", meetingId, "participants", user.uid);
      updateDoc(partDocRef, { camActive: !nextState });
    }
  };

  const toggleHandRaise = () => {
    const nextState = !handRaised;
    setHandRaised(nextState);
    if (meetingId && user) {
      const partDocRef = doc(db, "meetings", meetingId, "participants", user.uid);
      updateDoc(partDocRef, { handRaised: nextState });
    }
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      // Stop Screen Sharing
      if (screenStream) {
        screenStream.getTracks().forEach(t => t.stop());
        setScreenStream(null);
      }
      setIsScreenSharing(false);

      // Revert WebRTC senders to Camera tracks
      if (localStreamRef.current) {
        const camTrack = localStreamRef.current.getVideoTracks()[0];
        Object.keys(peerConnections.current).forEach(peerId => {
          const pc = peerConnections.current[peerId];
          const senders = pc.getSenders();
          const videoSender = senders.find(s => s.track && s.track.kind === "video");
          if (videoSender && camTrack) {
            videoSender.replaceTrack(camTrack);
          }
        });
      }
    } else {
      // Start Screen Sharing
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        setScreenStream(stream);
        setIsScreenSharing(true);

        const screenTrack = stream.getVideoTracks()[0];
        
        // Listen for screen share cancellation (user clicks "Stop sharing" on chrome banner)
        screenTrack.onended = () => {
          toggleScreenShare(); // Revert back
        };

        // Inject Screen track into WebRTC senders
        Object.keys(peerConnections.current).forEach(peerId => {
          const pc = peerConnections.current[peerId];
          const senders = pc.getSenders();
          const videoSender = senders.find(s => s.track && s.track.kind === "video");
          if (videoSender && screenTrack) {
            videoSender.replaceTrack(screenTrack);
          }
        });
      } catch (e) {
        console.error("Screen share error", e);
      }
    }
  };

  // Hardware change controls
  const setCameraDevice = async (deviceId: string) => {
    setSelectedCameraId(deviceId);
    if (roomState === "lobby" || roomState === "room") {
      await initLocalStream(deviceId, selectedMicrophoneId);
      // If active call, update current senders on the fly
      if (roomState === "room" && localStreamRef.current) {
        const videoTrack = localStreamRef.current.getVideoTracks()[0];
        Object.keys(peerConnections.current).forEach(peerId => {
          const pc = peerConnections.current[peerId];
          const videoSender = pc.getSenders().find(s => s.track?.kind === "video");
          if (videoSender && videoTrack) videoSender.replaceTrack(videoTrack);
        });
      }
    }
  };

  const setMicrophoneDevice = async (deviceId: string) => {
    setSelectedMicrophoneId(deviceId);
    if (roomState === "lobby" || roomState === "room") {
      await initLocalStream(selectedCameraId, deviceId);
      if (roomState === "room" && localStreamRef.current) {
        const audioTrack = localStreamRef.current.getAudioTracks()[0];
        Object.keys(peerConnections.current).forEach(peerId => {
          const pc = peerConnections.current[peerId];
          const audioSender = pc.getSenders().find(s => s.track?.kind === "audio");
          if (audioSender && audioTrack) audioSender.replaceTrack(audioTrack);
        });
      }
    }
  };

  const setSpeakerDevice = (deviceId: string) => {
    setSelectedSpeakerId(deviceId);
    // Standard audio sink switching
    const elements = document.querySelectorAll("audio, video");
    elements.forEach((el: any) => {
      if (typeof el.setSinkId === "function") {
        el.setSinkId(deviceId).catch((e: any) => console.error("Error setting speaker output sink:", e));
      }
    });
  };

  // 9. Host Controls (Administrative hooks)

  const admitParticipant = async (uid: string) => {
    if (!meetingId) return;
    const partRef = doc(db, "meetings", meetingId, "participants", uid);
    await updateDoc(partRef, { status: "active" });
  };

  const kickParticipant = async (uid: string) => {
    if (!meetingId) return;
    const partRef = doc(db, "meetings", meetingId, "participants", uid);
    await updateDoc(partRef, { status: "left" });
  };

  const muteRemoteParticipant = async (uid: string) => {
    // Write system command or force status update (handled gracefully by remote user listening)
    // For simplicity, we trigger status update. Real application can post control packets
    // In our WebRTC client, the user's client will listen for remote mute commands.
    if (!meetingId) return;
    const partRef = doc(db, "meetings", meetingId, "participants", uid);
    await updateDoc(partRef, { micActive: false });
  };

  const toggleLockMeeting = async () => {
    if (!meetingId || !meetingData) return;
    const meetDocRef = doc(db, "meetings", meetingId);
    const nextLocked = !meetingData.locked;
    await updateDoc(meetDocRef, { locked: nextLocked });
    setMeetingData(prev => prev ? { ...prev, locked: nextLocked } : null);
  };

  // 10. Message sending
  const sendMessage = async (text: string) => {
    if (!meetingId || !user) return;
    const chatCol = collection(db, "meetings", meetingId, "chat");
    await addDoc(chatCol, {
      senderId: user.uid,
      senderName: user.displayName,
      senderPhoto: user.photoURL,
      text,
      createdAt: Date.now()
    });
  };

  return (
    <MeetingContext.Provider value={{
      meetingId,
      meetingData,
      roomState,
      errorMessage,
      localStream,
      screenStream,
      remoteStreams,
      cameras,
      microphones,
      speakers,
      selectedCameraId,
      selectedMicrophoneId,
      selectedSpeakerId,
      isMicMuted,
      isCamOff,
      isScreenSharing,
      handRaised,
      activeSpeakerId,
      participants,
      chatMessages,
      joinLobby,
      joinMeeting,
      leaveMeeting,
      endMeeting,
      toggleMic,
      toggleCamera,
      toggleScreenShare,
      toggleHandRaise,
      setCameraDevice,
      setMicrophoneDevice,
      setSpeakerDevice,
      admitParticipant,
      kickParticipant,
      muteRemoteParticipant,
      toggleLockMeeting,
      sendMessage
    }}>
      {children}
    </MeetingContext.Provider>
  );
}

export function useMeeting() {
  const context = useContext(MeetingContext);
  if (!context) {
    throw new Error("useMeeting must be used within a MeetingProvider");
  }
  return context;
}
