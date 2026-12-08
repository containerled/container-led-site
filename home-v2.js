/* O vídeo do bloco só é baixado e toca quando aparece na tela. */
(() => {
  "use strict";
  const video = document.querySelector(".vitrine-video video");
  if (!video) return;
  let paused = false;
  document.querySelector(".hero-video-toggle")?.addEventListener("click", () => { setTimeout(() => { paused = video.paused; }, 50); });
  const play = () => { if (!paused) video.play().catch(() => {}); };
  if (!("IntersectionObserver" in window)) { play(); return; }
  new IntersectionObserver(([entry]) => { entry.isIntersecting ? play() : video.pause(); }, { threshold: .25 }).observe(video);
})();
