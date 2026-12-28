/** The hour with its minutes, as the style sheet reads it: `--h` on <html> decides how the wall is lit (app/tokens.css). */
export const SET_HOUR = "(function(){var d=new Date;document.documentElement.style.setProperty('--h',(d.getHours()+d.getMinutes()/60).toFixed(2))})()";

/** Set while somebody tries another hour on the page of the design system. */
let held = false;
export function setHour(hour?: number) {
  if (hour === undefined && held) return;
  held = hour !== undefined;
  const d = new Date();
  document.documentElement.style.setProperty('--h', (hour ?? d.getHours() + d.getMinutes() / 60).toFixed(2));
}
export const freeHour = () => { held = false; setHour(); };
