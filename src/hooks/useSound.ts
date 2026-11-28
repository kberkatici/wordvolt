"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sounds } from "@/lib/sound";

const STORAGE_KEY = "wordvolt:sound";

export function useSound() {
  const [enabled, setEnabled] = useState(true);
  const enabledRef = useRef(true);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "off") setEnabled(false);
    } catch {
      // Tarayıcı depolamayı engelliyorsa varsayılan (açık) kalır
    }
  }, []);

  useEffect(() => {
    enabledRef.current = enabled;
  });

  const play = useCallback((sound: () => void) => {
    if (enabledRef.current) sound();
  }, []);

  function toggle() {
    const next = !enabled;
    setEnabled(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      // Depolama kapalıysa tercih sadece bu oturumda geçerli olur
    }
    if (next) sounds.on();
  }

  return { enabled, toggle, play };
}