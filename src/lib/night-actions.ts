"use server";
import {z} from "zod";
import {admin,queryNight} from "./night-server";
import {categories,type Fields} from "./night";
const id=z.uuid();
const text=(max:number)=>z.string().trim().min(1).max(max);
const operations={
 "whispers.save":z.object({id:id.optional(),title:text(140),category:z.enum(categories),summary:text(500),body:text(30000),status:z.enum(["draft","published","archived"]),pinned:z.boolean()}),
 "whispers.delete":z.object({id}),
};
export async function changeNight(action:string,values:Fields){
 if(!Object.hasOwn(operations,action))return null;
 const parsed=operations[action as keyof typeof operations].safeParse(values);
 if(!parsed.success)return null;
 const [section,op]=action.split(".");
 if(section==="whispers")await admin();
 return queryNight<string|boolean>(section as "whispers",op,parsed.data);
}
