export const categories=["Rumor","Fofoca","Acontecimento","Comunicado","Desaparecimento","Movimentação"] as const;
export type Whisper={id:string;title:string;summary:string;body:string;category:typeof categories[number];pinned:boolean;published_at:string|null;status:string;demo?:boolean;editor?:string};
export type Person={id:string;name:string;photo?:string|null};
export type Fields=Record<string,string|boolean|number>;
export const dateText=(s:string)=>new Date(s).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short",timeZone:"America/Sao_Paulo"});
