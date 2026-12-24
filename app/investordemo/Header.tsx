"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "../../public/lab/site-nav.css";

export function Header({ inLab = false }: { inLab?: boolean }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const home = inLab ? "/oldui1" : "";
  return (
    <header className="site-header" onKeyDown={event => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <Link href={inLab ? home : "#content"} className="brand" onClick={() => setOpen(false)}>
        <Logo size={30} />Neo Norma
      </Link>
      <button ref={toggle} className="menu-toggle" aria-controls="main-links" aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
        <span /><span />
      </button>
      <nav id="main-links" aria-label="Main" data-open={open} onClick={() => setOpen(false)}>
        <a href={home + "#benchmarks"}>Evaluations</a>
        <a href="/lab" aria-current={inLab ? "location" : undefined}>Norma Lab</a>
        <a href={home + "#process"}>How it works</a>
        <a href={home + "#examples"}>Tests</a>
        <a href={home + "#contact"}>Contact</a>
      </nav>
    </header>
  );
}
