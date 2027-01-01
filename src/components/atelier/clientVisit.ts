import { createContext } from "react";

export type ClientEntry = { kind: "offer" | "job"; id: string };
export type ClientVisit = { id: string; from?: ClientEntry };
export const ClientDirectory = createContext<(visit: ClientVisit) => void>(() => {});
