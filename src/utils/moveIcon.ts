/** The mouse or the finger got to something with an icon: the icon moves once (`.is-touched` in index.css). */
export function moveIcon(holder: HTMLElement) {
  holder.classList.remove('is-touched');
  // Read the page, or the browser joins the two changes and nothing plays
  void holder.offsetWidth;
  holder.classList.add('is-touched');
}
