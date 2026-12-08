const drawings = {
  ingredients: `
    <path d="M37 134q24-8 43-2t40 0 41 0 42 3M43 143h154" class="diagram-rule"/>
    <path class="diagram-amber-line" d="M51 130c5-32 19-64 25-92"/>
    <path class="diagram-gold" d="M76 45c-10-12-5-23 4-28 4 12 3 21-4 28Zm-6 15c-11-3-16-11-15-21 11 2 17 10 15 21Zm-8 17c-13-3-18-11-18-21 13 3 19 10 18 21Zm-5 18c-12-1-20-10-20-20 13 2 21 9 20 20Zm13-32c5-11 13-15 24-13-3 10-12 15-24 13Zm-8 17c7-12 17-17 26-14-4 11-13 16-26 14Zm-6 18c7-11 16-15 26-13-4 11-16 16-26 13Z"/>
    <ellipse class="diagram-gold" cx="70" cy="127" rx="8" ry="3" transform="rotate(-16 70 127)"/>
    <ellipse class="diagram-gold" cx="84" cy="134" rx="6" ry="2.5" transform="rotate(12 84 134)"/>
    <path class="diagram-green" d="M121 61c-21 9-27 21-24 36 2 13 11 24 24 31 16-10 23-22 24-35 2-13-9-24-24-32Z"/>
    <path d="M121 52v9m0 1-12 22 12 11 12-11-12-22ZM100 79l-4 16 13 10 12-10 12 10 13-11-5-15m-38 28 6 10 12 11 13-13 5-9m-30 11 12-10 13 8" stroke="#283b20" stroke-width="1.7"/>
    <path class="diagram-blue" d="M171 36c-7 11-15 21-15 29a15 15 0 0 0 30 0c0-8-8-18-15-29z"/>
    <path d="M162 65c0 4 2 6 5 7" stroke-width="1.7"/>
    <g class="diagram-amber-line">
      <ellipse cx="176" cy="112" rx="8" ry="6" transform="rotate(-24 176 112)"/>
      <circle cx="185" cy="108" r="3.5"/>
      <ellipse cx="193" cy="123" rx="6" ry="4.5" transform="rotate(22 193 123)"/>
      <circle cx="164" cy="124" r="4"/>
    </g>
  `,
  milling: `
    <path d="M75 26h90l-12 37-19 15v9h-28v-9L87 63z"/>
    <path class="diagram-gold" d="M85 42h70l-7 19-17 13h-22L92 61z"/>
    <path d="M69 94a7 7 0 0 1 7-7h88a7 7 0 0 1 7 7v36l-21 17H90l-21-17z"/>
    <circle cx="105" cy="111" r="13"/><circle cx="135" cy="111" r="13"/>
    <path d="M105 105v12m-6-6h12m24-6v12m-6-6h12"/>
    <path class="diagram-amber-line" d="M112 155l-4 3m16-3 4 3m-9 4v3"/>
    <g class="brew-grains">
      <ellipse class="diagram-gold" cx="101" cy="11" rx="3.5" ry="6" transform="rotate(-22 101 11)"/>
      <ellipse class="diagram-gold" cx="120" cy="17" rx="3.2" ry="5.6" transform="rotate(23 120 17)"/>
      <ellipse class="diagram-gold" cx="138" cy="8" rx="3.5" ry="5.4" transform="rotate(14 138 8)"/>
    </g>
  `,
  mashing: `
    <path class="diagram-gold" d="M60 91q12-6 28 0t32 0 32 0 28 0v34q0 12-12 12H72q-12 0-12-12z"/>
    <path d="M54 68h132v55a18 18 0 0 1-18 18H72a18 18 0 0 1-18-18zM49 68h142M76 141v11m88-11v11"/>
    <path d="m138 42-24 76m-11-3 26 8m-21-12 24 7"/>
    <path class="diagram-blue" d="M86 20c-4 7-10 13-10 19a10 10 0 1 0 20 0c0-6-6-12-10-19z"/>
    <path class="diagram-amber-line" d="M147 57a17 17 0 0 1 15 13m3-8-3 8-8-2"/>
  `,
  lautering: `
    <path class="diagram-gold" d="M48 68h104v32H48z"/>
    <path d="M44 43h112v76a12 12 0 0 1-12 12H56a12 12 0 0 1-12-12zM44 102h112"/>
    <path d="M53 85h2m12 0h2m12 0h2m12 0h2m12 0h2m12 0h2m12 0h2"/>
    <path class="diagram-amber-line" d="M66 110v12m21-12v8m21-8v10m21-10v12"/>
    <path d="M156 111h27a8 8 0 0 1 8 8v5m-8 0h16m-28 15 4 15h32l4-15"/>
    <path class="diagram-amber-line" d="M191 129v8"/>
    <path class="diagram-gold" d="M176 145h30l-1 6h-28z"/>
  `,
  boiling: `
    <path class="diagram-gold" d="M61 91q12-7 24 0t24 0 24 0 24 0 22 0v26q0 12-11 12H72q-11 0-11-12z"/>
    <path d="M56 77h128v41a16 16 0 0 1-16 16H72a16 16 0 0 1-16-16zM56 84H43v20h13m128-20h13v20h-13"/>
    <g class="brew-steam">
      <path d="M86 63c-12-10 11-12 0-22" stroke-width="1.9"/>
      <path d="M105 64c-14-14 14-14 0-31" stroke-width="2.2"/>
      <path d="M125 63c-12-10 11-12 0-22" stroke-width="1.9"/>
    </g>
    <g class="brew-hop">
      <path class="diagram-green" d="M155 30q20 8 15 29-20-1-24-15-3-9 9-14z"/>
      <path d="m152 35 13 18m0-16-5 9m-12-3 11 1m-4-14 3-5" stroke="#283b20" stroke-width="1.7"/>
    </g>
    <path class="diagram-amber-line" d="M91 150q5-5 5-10 8 5 6 10m15 0q5-5 5-10 8 5 6 10m15 0q5-5 5-10 8 5 6 10"/>
  `,
  cooling: `
    <rect x="53" y="35" width="134" height="100" rx="14"/>
    <path class="diagram-amber-line" d="M36 58h116a10 10 0 0 1 0 20H90a10 10 0 0 0 0 20h114m-9-8 9 8-9 8"/>
    <path class="diagram-blue-line" d="M37 114h127a12 12 0 0 0 0-24h-8m-49-20H78a12 12 0 0 1 0-24h125m-9-7 9 7-9 7"/>
    <circle class="diagram-blue" cx="99" cy="150" r="4"/><circle class="diagram-blue" cx="117" cy="145" r="3"/>
    <circle class="diagram-blue" cx="133" cy="151" r="5"/>
  `,
  fermentation: `
    <path class="diagram-gold" d="M74 81q10-6 23 0t23 0 23 0 23 0v17l-39 34h-14L74 98z"/>
    <path d="M69 48q0-12 12-12h78q12 0 12 12v52l-42 38h-18l-42-38zM77 107v43m86-43v43M110 36V23h18v13"/>
    <path d="M119 23v-9h22v13h10"/>
    <g class="brew-bubbles" stroke-width="1.6">
      <circle cx="99" cy="111" r="3"/><circle cx="113" cy="92" r="4"/><circle cx="124" cy="105" r="3"/>
      <circle cx="140" cy="95" r="4"/><circle cx="146" cy="108" r="2.5"/>
      <circle cx="125" cy="69" r="3.5"/><circle cx="146" cy="61" r="2.5"/>
    </g>
  `,
  conditioning: `
    <path d="M52 56a27 27 0 0 1 54 0v66a13 13 0 0 1-13 13H65a13 13 0 0 1-13-13zM62 134v15m34-15v15"/>
    <path d="M134 56a27 27 0 0 1 54 0v66a13 13 0 0 1-13 13h-28a13 13 0 0 1-13-13zM144 134v15m34-15v15"/>
    <path class="diagram-gold" d="M57 91h44v30q0 9-9 9H66q-9 0-9-9zM139 91h44v30q0 9-9 9h-26q-9 0-9-9z"/>
    <path d="M62 122h34m48 0h34M106 79h27m-7-6 7 6-7 6"/>
    <path class="diagram-blue-line" d="M76 63v16m-7-12 14 8m0-8-14 8m92-12v16m-7-12 14 8m0-8-14 8"/>
  `,
  serving: `
    <defs>
      <clipPath id="brew-glass">
        <path d="M84 56h72l-8 84q-1 7-8 7h-40q-7 0-8-7Z"/>
      </clipPath>
    </defs>
    <path class="diagram-rule" d="M55 153h130M62 145h14m90 0h12"/>
    <path class="brew-pour diagram-amber-line" d="M116 20v56" stroke-width="6"/>
    <g clip-path="url(#brew-glass)">
      <g class="brew-fill">
        <path class="diagram-gold" d="M87 81q8-7 17-1t17 0 18 0 17 0v67H87Z"/>
        <path class="diagram-foam" d="M85 70q7-6 15 0 8-7 17-2 10-6 19 0 10-5 19 2l-1 10q-8 5-18 1-9 4-18 0-10 5-19 0-7 4-13 2Z"/>
        <path class="diagram-amber-line" d="M98 123h37m-35 10h34" opacity=".55"/>
        <g class="diagram-foam">
          <circle cx="108" cy="111" r="2"/><circle cx="117" cy="99" r="1.5"/><circle cx="130" cy="119" r="2.2"/><circle cx="137" cy="100" r="1.4"/>
        </g>
      </g>
    </g>
    <path d="M84 56h72l-8 84q-1 7-8 7h-40q-7 0-8-7ZM92 62h56m-51 26 3 30m45-27-4 47"/>
    <path class="diagram-green-line" d="M69 62l-8-9m8 25-13-2m111-16 9-10m-9 27 14-3"/>
  `,
};

export function brewingDrawing(stage) {
  return `<svg class="brew-drawing" viewBox="0 0 240 172" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path class="diagram-rule" d="M28 144V36m184 108V36M24 144h10m172 0h10M24 36h10m172 0h10M51 161h138" />
    ${drawings[stage]}
  </svg>`;
}
