import {GothicShell} from "./gothic-shell";
import {APP_NAV} from "@/lib/site-nav";
import {AccountActions} from "./auth/account-actions";
import type {ReactNode} from "react";
export function NightPage({title,children}:{title:string;children:ReactNode}){
return <GothicShell navItems={APP_NAV} actions={<AccountActions/>} homeHref="/app"><div className="folio"><h1>{title}</h1><div data-divider aria-hidden/>{children}</div></GothicShell>
}
export function Unavailable(){return <p role="status" className="muted">Este conteúdo está indisponível no momento. Tente novamente mais tarde.</p>}
