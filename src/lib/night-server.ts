import "server-only";
import {notFound} from "next/navigation";
import {requireUser} from "@/lib/characters";
import {requireCouncilStaff} from "@/lib/council";
import type {Fields} from "./night";

export async function admin(){
 const staff=await requireCouncilStaff();
 if(staff.role!=="admin")notFound();
 return staff;
}

export async function queryNight<T>(section:"whispers"|"bonds"|"journal"|"mail",op:string,p:Fields={}){
 const {supabase}=await requireUser();
 const {data,error}=await supabase.rpc(`vm_${section}`,{op,p});
 if(error) return null;
 return data as T;
}
