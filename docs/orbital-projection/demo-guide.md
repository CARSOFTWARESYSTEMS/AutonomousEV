# Executive demonstration guide (10 minutes)

Start it from the opening view (**Executive demonstration · 10 minutes, live**) or open
`…/orbital-projection-screen#demo` (`#demo/7` starts at step 7). A strip under the top bar shows the step,
the talking point, a live figure from the engine and the time. Each step lasts one minute and advances by
itself; **Pause** holds it, the arrows (or Shift + ←/→, Page Up/Down) move between steps and **×** or Esc
ends the demo. Everything on screen is the working simulator — there is no video.

| Min | Step | What the demo does | What to say |
|---|---|---|---|
| 0–1 | Experience orbit | Experience scene 2, nominal pass | Earth, station and space computed live for a 400 km orbit. |
| 1–2 | Enter the spacecraft | Scene 4: Earth through the nadir viewport | The window shows the same orbital state, from inside. |
| 2–3 | Explain orbital physics | Scene 7 with period, speed and β | Kepler's laws and shadow geometry produce these values. |
| 3–4 | Orbital sunset | Scene 5; time accelerated to 4× after 4 s | A calculated eclipse entry; the light fades through the penumbra. |
| 4–5 | Reveal the facility | Scene 14 at 1× | Cabin mock-up, viewport displays, EVA screen, rack, control room. |
| 5–6 | Explore the hardware | Projector exploded with its light path; render node at 25 s; connectivity at 42 s | Representative equipment classes and every cable behind a screen. |
| 6–7 | Operate multiple displays | Operate, quad wall, daylight pass | Independent clients, one clock. Press **Launch a display** to open a window. |
| 7–8 | EVA visual environment | EVA layout, sunset approaching at 2× | The external view during the same event on every client. |
| 8–9 | Fault recovery | Unplug RN-3 network; restored and resynchronised at 32 s | STALE, then LOST holding the last state; recovery on restore. |
| 9–10 | Engineering evidence | EoI traceability, then Verification at 30 s | Requirements traced to code and tests; nothing is marked validated. |

Before presenting:

- Use a desktop browser on a machine with a discrete or Apple-silicon GPU; check the frame rate under
  Operate → Advanced diagnostics.
- Allow pop-ups for the site if you will launch a display window in step 7.
- For a second screen, open a display window first (see the multi-monitor guide) and keep it on the
  projector while the console runs the demo.
- Faults injected by the demo are cleared when it ends.
