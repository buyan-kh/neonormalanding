"use client";

import { useState } from "react";
import { Logo } from "@/components/Logo";

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="mast wrap" onKeyDown={event => {
      if (event.key === "Escape") setOpen(false);
    }}>
      <a href="#content" className="brand" onClick={() => setOpen(false)}>
        <Logo size={30} />Neo Norma
      </a>
      <button className="menu-toggle" aria-controls="main-links" aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
        <span /><span />
      </button>
      <nav id="main-links" aria-label="Main" data-open={open} onClick={() => setOpen(false)}>
        <a href="#benchmarks">Evaluations</a>
        <a href="/lab">Norma Lab</a>
        <a href="#process">How it works</a>
        <a href="#examples">Tests</a>
        <a href="/marketplace">Marketplace</a>
        <a href="/thesis">Thesis</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
  );
}
