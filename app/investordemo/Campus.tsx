"use client";

import { useEffect, useRef, useState } from "react";

export function Campus() {
  const button = useRef<HTMLButtonElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  useEffect(() => {
    const film = video.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let manual = false;
    function sync(){
      if(!visible || manual || document.hidden || reduced.matches) film.pause();
      else film.play().catch(()=>setPaused(true));
    }
    function start(){ setPaused(false); }
    function stop(){ setPaused(true); }
    function toggle(){
      manual=!film.paused;
      if(manual) film.pause();
      else film.play().catch(()=>setPaused(true));
    }
    const control = button.current!;
    control.addEventListener("click",toggle);
    film.addEventListener("playing",start);
    film.addEventListener("pause",stop);
    const observer=new IntersectionObserver(([entry])=>{
      if(visible!==entry.isIntersecting) {visible=entry.isIntersecting;sync();}
    });
    observer.observe(film);
    reduced.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    sync();
    return ()=>{

      observer.disconnect();
      control.removeEventListener("click",toggle);
      film.removeEventListener("playing",start);
      film.removeEventListener("pause",stop);
      reduced.removeEventListener("change",sync);
      document.removeEventListener("visibilitychange",sync);
    };
  },[]);
  return <>
    <div className="panorama" aria-hidden="true">
      <video ref={video} muted playsInline loop poster="/campus.png" preload="none" src="/campus.mp4" />

    </div>
    <button ref={button} className="playback" type="button" aria-label={paused?"Play campus animation":"Pause campus animation"}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={paused?"M4 2L14 8L4 14Z":"M4 2h3v12H4zM9 2h3v12H9z"} /></svg>
    </button>
  </>;
}
