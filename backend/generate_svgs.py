import os

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "public", "images", "products")
os.makedirs(OUT_DIR, exist_ok=True)


def wrap_svg(inner: str, subtitle: str) -> str:
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F5F2"/>
      <stop offset="100%" stop-color="#EAE8E2"/>
    </linearGradient>
    <linearGradient id="plinth" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E2DFD7"/>
      <stop offset="100%" stop-color="#D5D1C8"/>
    </linearGradient>
    <linearGradient id="navyGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#163056"/>
      <stop offset="100%" stop-color="#0B1D39"/>
    </linearGradient>
    <linearGradient id="orangeGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F97316"/>
      <stop offset="100%" stop-color="#C2410C"/>
    </linearGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#0B1D39" flood-opacity="0.12"/>
    </filter>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <ellipse cx="400" cy="472" rx="230" ry="26" fill="#0B1D39" opacity="0.08"/>
  <rect x="130" y="458" width="540" height="18" rx="4" fill="url(#plinth)"/>
  <g filter="url(#softShadow)">
    {inner}
  </g>
  <text x="400" y="546" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13" letter-spacing="2.5" fill="#64748B">{subtitle}</text>
</svg>'''


SVGS = {
    "bookshelf_speakers.svg": wrap_svg('''
      <rect x="210" y="170" width="165" height="288" rx="12" fill="url(#navyGrad)"/>
      <rect x="425" y="170" width="165" height="288" rx="12" fill="url(#navyGrad)"/>
      <circle cx="292.5" cy="240" r="24" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/>
      <circle cx="292.5" cy="240" r="8" fill="#EA580C"/>
      <circle cx="292.5" cy="355" r="54" fill="#0F172A" stroke="#CBD5E1" stroke-width="3"/>
      <circle cx="292.5" cy="355" r="20" fill="#334155"/>
      <circle cx="507.5" cy="240" r="24" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/>
      <circle cx="507.5" cy="240" r="8" fill="#EA580C"/>
      <circle cx="507.5" cy="355" r="54" fill="#0F172A" stroke="#CBD5E1" stroke-width="3"/>
      <circle cx="507.5" cy="355" r="20" fill="#334155"/>
    ''', "STUDIO ACOUSTICS · BI-AMP MONITORS"),

    "mechanical_keyboard.svg": wrap_svg('''
      <rect x="145" y="230" width="510" height="195" rx="14" fill="url(#navyGrad)" stroke="#334155" stroke-width="3"/>
      <rect x="165" y="250" width="470" height="155" rx="8" fill="#0F172A"/>
      <rect x="176" y="262" width="32" height="26" rx="4" fill="url(#orangeGrad)"/>
      <rect x="214" y="262" width="32" height="26" rx="4" fill="#E2E8F0"/>
      <rect x="252" y="262" width="32" height="26" rx="4" fill="#E2E8F0"/>
      <rect x="290" y="262" width="32" height="26" rx="4" fill="#E2E8F0"/>
      <rect x="328" y="262" width="32" height="26" rx="4" fill="#CBD5E1"/>
      <rect x="366" y="262" width="32" height="26" rx="4" fill="#CBD5E1"/>
      <rect x="404" y="262" width="32" height="26" rx="4" fill="#E2E8F0"/>
      <rect x="442" y="262" width="32" height="26" rx="4" fill="#E2E8F0"/>
      <rect x="480" y="262" width="32" height="26" rx="4" fill="#E2E8F0"/>
      <rect x="518" y="262" width="60" height="26" rx="4" fill="#94A3B8"/>
      <circle cx="606" cy="275" r="14" fill="#CBD5E1" stroke="#EA580C" stroke-width="3"/>
      <rect x="176" y="296" width="46" height="26" rx="4" fill="#94A3B8"/>
      <rect x="228" y="296" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="266" y="296" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="304" y="296" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="342" y="296" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="380" y="296" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="418" y="296" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="456" y="296" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="494" y="296" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="532" y="296" width="90" height="26" rx="4" fill="#CBD5E1"/>
      <rect x="176" y="330" width="58" height="26" rx="4" fill="#94A3B8"/>
      <rect x="240" y="330" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="278" y="330" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="316" y="330" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="354" y="330" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="392" y="330" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="430" y="330" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="468" y="330" width="32" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="506" y="330" width="116" height="26" rx="4" fill="url(#orangeGrad)"/>
      <rect x="176" y="364" width="44" height="26" rx="4" fill="#94A3B8"/>
      <rect x="226" y="364" width="44" height="26" rx="4" fill="#94A3B8"/>
      <rect x="276" y="364" width="210" height="26" rx="4" fill="#F8FAFC"/>
      <rect x="492" y="364" width="42" height="26" rx="4" fill="#94A3B8"/>
      <rect x="540" y="364" width="82" height="26" rx="4" fill="#94A3B8"/>
    ''', "CNC ALUMINUM · 75% TACTILE MECHANICAL"),

    "wireless_dock.svg": wrap_svg('''
      <rect x="230" y="405" width="340" height="53" rx="10" fill="url(#navyGrad)"/>
      <rect x="315" y="210" width="130" height="195" rx="14" fill="#1E293B" stroke="#94A3B8" stroke-width="4"/>
      <circle cx="380" cy="295" r="34" fill="none" stroke="#EA580C" stroke-width="4"/>
      <line x1="380" y1="329" x2="380" y2="348" stroke="#EA580C" stroke-width="4" stroke-linecap="round"/>
      <rect x="475" y="275" width="60" height="130" rx="8" fill="#334155"/>
      <circle cx="505" cy="275" r="24" fill="#CBD5E1" stroke="#0B1D39" stroke-width="3"/>
      <ellipse cx="285" cy="402" rx="34" ry="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    ''', "QI2 MAGNETIC · 3-IN-1 VALET DOCK"),

    "gooseneck_kettle.svg": wrap_svg('''
      <rect x="285" y="425" width="230" height="33" rx="6" fill="#0F172A"/>
      <circle cx="485" cy="441" r="9" fill="#EA580C"/>
      <path d="M310 220 L465 220 L490 425 L285 425 Z" fill="url(#navyGrad)"/>
      <ellipse cx="387.5" cy="220" rx="77.5" ry="12" fill="#1E3A5F"/>
      <ellipse cx="387.5" cy="210" rx="16" ry="7" fill="#9A6B42"/>
      <path d="M295 390 C235 390, 225 270, 200 215" fill="none" stroke="#0B1D39" stroke-width="14" stroke-linecap="round"/>
      <path d="M472 250 L535 250 C550 250, 555 370, 520 385" fill="none" stroke="#9A6B42" stroke-width="20" stroke-linecap="round"/>
    ''', "PRECISION BREWING · GOOSENECK KETTLE"),

    "ceramic_carafe.svg": wrap_svg('''
      <path d="M325 275 L475 275 L455 458 L345 458 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/>
      <path d="M340 355 L460 355 L455 458 L345 458 Z" fill="#92400E" opacity="0.25"/>
      <path d="M300 175 L500 175 L435 275 L365 275 Z" fill="url(#navyGrad)"/>
      <path d="M475 305 C515 305, 515 395, 465 405" fill="none" stroke="#CBD5E1" stroke-width="12" stroke-linecap="round"/>
      <rect x="530" y="388" width="66" height="70" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="3"/>
      <rect x="530" y="388" width="66" height="12" fill="#EA580C" opacity="0.85"/>
    ''', "WHEEL-THROWN STONEWARE · POUR-OVER SET"),

    "chef_knife.svg": wrap_svg('''
      <path d="M165 340 C260 335, 390 310, 470 285 L470 355 C350 365, 210 358, 165 340 Z" fill="#CBD5E1" stroke="#64748B" stroke-width="2"/>
      <path d="M165 340 C250 345, 360 352, 470 355 L470 345 C360 343, 250 340, 165 340 Z" fill="#F8FAFC"/>
      <rect x="470" y="294" width="18" height="46" rx="2" fill="#EA580C"/>
      <path d="M488 296 L640 288 L644 332 L488 338 Z" rx="6" fill="#7C4A2D"/>
      <circle cx="535" cy="314" r="5" fill="#D97706"/>
      <circle cx="595" cy="311" r="5" fill="#D97706"/>
    ''', "HIGH-CARBON STEEL · 8-INCH CHEF KNIFE"),

    "canvas_backpack.svg": wrap_svg('''
      <rect x="275" y="165" width="250" height="293" rx="34" fill="url(#navyGrad)"/>
      <path d="M275 235 C275 180, 525 180, 525 235 L525 270 L275 270 Z" fill="#1E3A5F"/>
      <rect x="330" y="210" width="24" height="110" rx="6" fill="#9A6B42"/>
      <rect x="446" y="210" width="24" height="110" rx="6" fill="#9A6B42"/>
      <rect x="330" y="295" width="24" height="16" rx="3" fill="#EA580C"/>
      <rect x="446" y="295" width="24" height="16" rx="3" fill="#EA580C"/>
      <rect x="310" y="335" width="180" height="95" rx="12" fill="#0F172A" opacity="0.45"/>
      <path d="M365 165 C365 135, 435 135, 435 165" fill="none" stroke="#9A6B42" stroke-width="14" stroke-linecap="round"/>
    ''', "18OZ WAXED CANVAS · COMMUTER PACK"),

    "merino_sweater.svg": wrap_svg('''
      <path d="M295 165 L505 165 L595 270 L545 315 L505 265 L505 450 L295 450 L295 265 L255 315 L205 270 Z" fill="url(#navyGrad)"/>
      <path d="M355 165 Q400 205 445 165" fill="none" stroke="#EA580C" stroke-width="8" stroke-linecap="round"/>
      <line x1="330" y1="220" x2="330" y2="430" stroke="#1E3A5F" stroke-width="4" stroke-dasharray="10 8"/>
      <line x1="365" y1="220" x2="365" y2="430" stroke="#1E3A5F" stroke-width="4" stroke-dasharray="10 8"/>
      <line x1="400" y1="220" x2="400" y2="430" stroke="#1E3A5F" stroke-width="4" stroke-dasharray="10 8"/>
      <line x1="435" y1="220" x2="435" y2="430" stroke="#1E3A5F" stroke-width="4" stroke-dasharray="10 8"/>
      <line x1="470" y1="220" x2="470" y2="430" stroke="#1E3A5F" stroke-width="4" stroke-dasharray="10 8"/>
      <rect x="295" y="426" width="210" height="24" fill="#0F172A"/>
    ''', "EXTRA-FINE MERINO · WAFFLE KNIT"),

    "leather_wallet.svg": wrap_svg('''
      <rect x="235" y="210" width="330" height="220" rx="18" fill="#8B4513"/>
      <rect x="249" y="224" width="302" height="192" rx="12" fill="none" stroke="#F59E0B" stroke-width="2" stroke-dasharray="6 5" opacity="0.6"/>
      <path d="M235 280 L565 280 L565 412 C565 422, 557 430, 547 430 L253 430 C243 430, 235 422, 235 412 Z" fill="#70360D"/>
      <rect x="265" y="240" width="120" height="65" rx="6" fill="url(#navyGrad)"/>
      <rect x="395" y="240" width="140" height="65" rx="6" fill="url(#orangeGrad)"/>
    ''', "TUSCAN FULL-GRAIN · CARDFOLIO"),

    "field_watch.svg": wrap_svg('''
      <rect x="358" y="130" width="84" height="340" rx="10" fill="#334155"/>
      <rect x="358" y="130" width="84" height="340" rx="10" fill="none" stroke="#0B1D39" stroke-width="4"/>
      <circle cx="400" cy="300" r="95" fill="#94A3B8" stroke="#475569" stroke-width="8"/>
      <circle cx="400" cy="300" r="80" fill="url(#navyGrad)"/>
      <circle cx="400" cy="300" r="68" fill="none" stroke="#E2E8F0" stroke-width="2" stroke-dasharray="2 14"/>
      <line x1="400" y1="300" x2="400" y2="245" stroke="#F8FAFC" stroke-width="5" stroke-linecap="round"/>
      <line x1="400" y1="300" x2="442" y2="322" stroke="#F8FAFC" stroke-width="4" stroke-linecap="round"/>
      <line x1="400" y1="300" x2="365" y2="262" stroke="#EA580C" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="400" cy="300" r="6" fill="#EA580C"/>
    ''', "GRADE 5 TITANIUM · SOLAR FIELD WATCH"),

    "brass_pen.svg": wrap_svg('''
      <g transform="rotate(-22 400 310)">
        <rect x="190" y="294" width="380" height="32" rx="8" fill="#D97706"/>
        <rect x="190" y="294" width="150" height="32" rx="8" fill="#B45309"/>
        <rect x="336" y="292" width="14" height="36" fill="#0B1D39"/>
        <polygon points="570,298 625,310 570,322" fill="#CBD5E1"/>
        <rect x="220" y="286" width="105" height="6" rx="3" fill="#0B1D39"/>
      </g>
    ''', "SOLID C36000 BRASS · FOUNTAIN PEN"),

    "desk_clock.svg": wrap_svg('''
      <circle cx="400" cy="295" r="132" fill="url(#navyGrad)" stroke="#CBD5E1" stroke-width="10"/>
      <circle cx="400" cy="295" r="110" fill="#F8FAFC"/>
      <circle cx="400" cy="295" r="98" fill="none" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="3 12"/>
      <line x1="400" y1="295" x2="400" y2="225" stroke="#0B1D39" stroke-width="5" stroke-linecap="round"/>
      <line x1="400" y1="295" x2="452" y2="295" stroke="#0B1D39" stroke-width="4" stroke-linecap="round"/>
      <line x1="400" y1="295" x2="352" y2="338" stroke="#EA580C" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="400" cy="295" r="7" fill="#EA580C"/>
      <rect x="355" y="425" width="90" height="33" rx="4" fill="#334155"/>
    ''', "ANODIZED INSTRUMENT · DESK HYGROMETER"),

    "monitor_riser.svg": wrap_svg('''
      <rect x="145" y="340" width="510" height="24" rx="5" fill="#7C4A2D"/>
      <rect x="175" y="364" width="18" height="94" fill="#0B1D39"/>
      <rect x="607" y="364" width="18" height="94" fill="#0B1D39"/>
      <rect x="240" y="372" width="320" height="14" rx="3" fill="#334155"/>
      <rect x="295" y="175" width="210" height="135" rx="8" fill="#0F172A" stroke="#CBD5E1" stroke-width="5"/>
      <rect x="385" y="310" width="30" height="30" fill="#94A3B8"/>
      <rect x="540" y="324" width="75" height="16" rx="4" fill="#EA580C"/>
    ''', "FSC AMERICAN WALNUT · DUAL MONITOR RISER"),

    "desk_mat.svg": wrap_svg('''
      <polygon points="150,280 650,280 700,430 100,430" fill="#475569"/>
      <polygon points="150,280 225,280 190,430 100,430" fill="#8B4513"/>
      <rect x="275" y="325" width="210" height="72" rx="6" fill="url(#navyGrad)"/>
      <rect x="520" y="340" width="52" height="44" rx="18" fill="#E2E8F0"/>
      <circle cx="605" cy="332" r="24" fill="#FFFFFF" stroke="#EA580C" stroke-width="4"/>
    ''', "GERMAN MERINO FELT · ARCHITECTURAL DESK MAT"),

    "table_lantern.svg": wrap_svg('''
      <rect x="330" y="425" width="140" height="33" rx="6" fill="url(#navyGrad)"/>
      <rect x="342" y="220" width="116" height="205" rx="16" fill="#FEF3C7" stroke="#CBD5E1" stroke-width="4"/>
      <ellipse cx="400" cy="322" rx="40" ry="65" fill="#F59E0B" opacity="0.35"/>
      <rect x="320" y="196" width="160" height="28" rx="10" fill="url(#orangeGrad)"/>
      <path d="M350 196 C350 140, 450 140, 450 196" fill="none" stroke="#0B1D39" stroke-width="10" stroke-linecap="round"/>
    ''', "IP54 CORDLESS · HALO TABLE LANTERN"),

    "titanium_flask.svg": wrap_svg('''
      <rect x="332" y="195" width="136" height="263" rx="22" fill="#94A3B8"/>
      <rect x="345" y="195" width="38" height="263" fill="#CBD5E1" opacity="0.5"/>
      <rect x="332" y="388" width="136" height="36" fill="url(#orangeGrad)"/>
      <rect x="358" y="150" width="84" height="45" rx="8" fill="url(#navyGrad)"/>
      <circle cx="400" cy="144" r="14" fill="none" stroke="#0B1D39" stroke-width="6"/>
    ''', "GRADE 1 TITANIUM · VACUUM CAMP FLASK"),

    "shell_jacket.svg": wrap_svg('''
      <path d="M295 160 L505 160 L600 285 L548 328 L505 265 L505 455 L295 455 L295 265 L252 328 L200 285 Z" fill="url(#navyGrad)"/>
      <path d="M350 160 C350 112, 450 112, 450 160" fill="#1E3A5F"/>
      <line x1="400" y1="160" x2="400" y2="455" stroke="#EA580C" stroke-width="6"/>
      <rect x="325" y="295" width="44" height="12" rx="3" fill="#EA580C"/>
      <rect x="431" y="295" width="44" height="12" rx="3" fill="#EA580C"/>
    ''', "20,000MM 3-LAYER · ALPINE SHELL"),

    "field_notebooks.svg": wrap_svg('''
      <rect x="230" y="215" width="175" height="243" rx="6" fill="url(#navyGrad)"/>
      <rect x="325" y="195" width="175" height="243" rx="6" fill="url(#orangeGrad)"/>
      <rect x="410" y="175" width="175" height="243" rx="6" fill="#334155"/>
      <rect x="424" y="175" width="14" height="243" fill="#0F172A"/>
      <rect x="462" y="220" width="86" height="42" rx="3" fill="#F8FAFC"/>
      <line x1="474" y1="236" x2="536" y2="236" stroke="#0B1D39" stroke-width="3"/>
      <line x1="474" y1="248" x2="520" y2="248" stroke="#64748B" stroke-width="2"/>
    ''', "120GSM ARCHIVAL · SMYTH-SEWN TRIO"),

    "trekking_poles.svg": wrap_svg('''
      <g transform="rotate(14 400 310)">
        <rect x="355" y="125" width="16" height="335" rx="4" fill="#1E293B"/>
        <rect x="352" y="125" width="22" height="68" rx="6" fill="#9A6B42"/>
        <rect x="353" y="280" width="20" height="18" rx="2" fill="#EA580C"/>
        <polygon points="357,460 369,460 363,485" fill="#CBD5E1"/>
      </g>
      <g transform="rotate(-14 400 310)">
        <rect x="429" y="125" width="16" height="335" rx="4" fill="#1E293B"/>
        <rect x="426" y="125" width="22" height="68" rx="6" fill="#9A6B42"/>
        <rect x="427" y="280" width="20" height="18" rx="2" fill="#EA580C"/>
        <polygon points="431,460 443,460 437,485" fill="#CBD5E1"/>
      </g>
    ''', "3K CARBON FIBER · FOLDING TREKKING POLES"),

    "custom_studio_placeholder.svg": wrap_svg('''
      <rect x="290" y="210" width="220" height="220" rx="24" fill="url(#navyGrad)"/>
      <rect x="330" y="250" width="140" height="140" rx="14" fill="none" stroke="#EA580C" stroke-width="6"/>
      <circle cx="400" cy="320" r="32" fill="#F8FAFC"/>
    ''', "MARKETHUB · SELLER CATALOG ITEM"),
}

for filename, content in SVGS.items():
    with open(os.path.join(OUT_DIR, filename), "w", encoding="utf-8") as f:
        f.write(content)

print(f"Generated {len(SVGS)} SVG product assets in {OUT_DIR}")
