# Kitab UI test report

Chromium on Ubuntu 24.04: both workflows passed.
- Hadith preview (synthetic text only): https://github.com/Abazahra/Al-Murib-Digital/actions/runs/49924059740
- Actual index.html Kitab navigator: https://github.com/Abazahra/Al-Murib-Digital/actions/runs/49924066571

Viewports: 360, 768, 1366 px. Actual navigator tests: six category buttons, counts 6/3/2/3/4/9, remains within Kitab, opens first Nahwu book, RTL text, chapter selector, three action buttons visible, back to category. Preview tests: nine selections, synthetic Arabic search, RTL, no horizontal overflow or runtime errors.

Not yet verified: visual equivalence to approved screenshots, actual AI responses, chapter next/previous interaction, search of terms/material beyond titles, full regression of other navigators, real device tests, Tafsir/Fiqh reader integration, publication of hadith sources. No production deployment. Acceptance criteria remain KITAB-UI-ACCEPTANCE.md.
