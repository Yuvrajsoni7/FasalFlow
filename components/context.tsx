"use client";
import { createContext, useContext } from "react";
import type { Workspace } from "../lib/domain";
export type Result = {workspace:Workspace;orderId?:string};
export type AppContext = {
  data:Workspace; act:(action:string,fields?:Record<string,unknown>)=>Promise<Result>;
  busy:boolean; toast:(message:string)=>void; replay:()=>void;
  theme:"light"|"dark"; setTheme:(theme:"light"|"dark")=>void;
};
export const Context=createContext<AppContext|null>(null);
export function useApp() {const c=useContext(Context);if(!c)throw new Error("Missing workspace");return c;}
