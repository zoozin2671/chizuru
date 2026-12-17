"use client";

import { Appearance } from "@/components/screens/Appearance";
import { Candidates } from "@/components/screens/Candidates";
import { ChatIntro, ChatList, ChatRoom } from "@/components/screens/Chat";
import { AgeGate, GenderSelect, Login, Splash, Underage } from "@/components/screens/Intro";
import { Notice } from "@/components/screens/Notice";
import { Personality } from "@/components/screens/Personality";
import { Memories, Settings } from "@/components/screens/Settings";
import { StoreProvider, useStore } from "@/lib/store";

function Router() {
  const { state } = useStore();
  // 연인이 없는데 채팅·설정 화면으로 오면 처음으로 돌린다.
  const needsPartner = ["chatIntro", "chatList", "chatRoom", "settings", "memories"].includes(state.screen);
  if (needsPartner && !state.partner) return <Login />;

  switch (state.screen) {
    case "splash":
      return <Splash />;
    case "login":
      return <Login />;
    case "age":
      return <AgeGate />;
    case "underage":
      return <Underage />;
    case "gender":
      return <GenderSelect />;
    case "appearance":
      return <Appearance />;
    case "candidates":
      return <Candidates />;
    case "personality":
      return <Personality />;
    case "notice":
      return <Notice />;
    case "chatIntro":
      return <ChatIntro />;
    case "chatList":
      return <ChatList />;
    case "chatRoom":
      return <ChatRoom />;
    case "settings":
      return <Settings />;
    case "memories":
      return <Memories />;
  }
}

export default function Home() {
  return (
    <StoreProvider>
      <Router />
    </StoreProvider>
  );
}
