"use client";

import { useEffect } from "react";
import { markNotificationsReadAction } from "@/lib/darkgram-actions";

/** Marca como lidas assim que a página abre (o destaque das novas fica nesta visita). */
export function MarkNotificationsRead() {
  useEffect(() => {
    void markNotificationsReadAction();
  }, []);
  return null;
}
