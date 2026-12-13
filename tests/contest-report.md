# FitStreak contest-copy test report

Run: 2026-12-13T08:09:43.422Z
Result: **256 passed, 1 failed** (257 checks)

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| 1 | preloader covers the first load | pass |  |
| 2 | preloader clears itself | pass |  |
| 3 | loads with no console errors | pass | [] |
| 4 | first run shows the welcome sheet | pass |  |
| 5 | welcome starts the guided tour | pass |  |
| 6 | tour has a step counter | pass |  |
| 7 | tour advances | pass |  |
| 8 | tour can be skipped | pass |  |
| 9 | the esports note opens on entry | pass |  |
| 10 | the note explains why esports is separate | pass |  |
| 11 | the note links to the full page | pass |  |
| 12 | the note is dismissible | pass |  |
| 13 | the note does not nag twice in one session | pass |  |
| 14 | welcome is marked as seen | pass |  |
| 15 | storage consent bar appears on a first visit | pass |  |
| 16 | consent bar says what is stored | pass |  |
| 17 | consent is remembered | pass |  |
| 18 | consent bar does not come back | pass |  |
| 19 | fresh log: total is 0 min | pass | 0 min |
| 20 | fresh log: 0 / 7 active days | pass | 0 / 7 |
| 21 | fresh log: goal reads 0 / 300 min | pass | 0 / 300 min |
| 22 | fresh log: no saved rows | pass | 0 |
| 23 | fresh log: empty state explains itself | pass |  |
| 24 | fresh log: empty state offers the demo button | pass |  |
| 25 | fresh log: demo banner is hidden | pass |  |
| 26 | fresh log: asks for a first session | pass |  directions_run No activity logged yet. Log your first session today! Log now flag You're 300 minutes short of this week's goal.  |
| 27 | real entry: total is 30 min | pass | 30 min |
| 28 | real entry: 1 / 7 active days | pass | 1 / 7 |
| 29 | real entry: goal reads 30 / 300 min | pass | 30 / 300 min |
| 30 | real entry: ring at 10% | pass | 10% |
| 31 | real entry: one saved row | pass | 1 |
| 32 | real entry: shortfall alert recomputed | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 33 | real entry: inactivity alert cleared | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 270 minutes short of this week's goal.  |
| 34 | real entry: still no demo banner | pass |  |
| 35 | real entry survives a reload | pass | 30 min |
| 36 | deleting the last entry restores the empty state | pass |  |
| 37 | deleting the last entry zeroes the total | pass | 0 min |
| 38 | demo load: physical total is 180 min | pass | 180 min |
| 39 | demo load: physical active days is 4 / 7 | pass | 4 / 7 |
| 40 | demo load: goal reads 180 / 300 min | pass | 180 / 300 min |
| 41 | demo load: goal ring at 60% | pass | 60% |
| 42 | demo load: inactivity alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 43 | demo load: shortfall alert exact | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 44 | demo load: history shows all 6 records including esports | pass | 6 |
| 45 | demo load: banner names the demo and offers a clear | pass |  |
| 46 | esports row is labelled tracked | pass |  |
| 47 | chart lists 5 physical activities | pass | 7 |
| 48 | chart has a tracked-not-counted section | pass |  |
| 49 | chart shows esports 30 min outside the total | pass |  |
| 50 | esports panel says tracked, not counted | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on thei |
| 51 | esports panel shows the week total | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks  |
| 52 | esports panel names the top title | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 53 | esports panel states the physical/esports split | pass |  sports_esports Esports log — tracked, not counted Gaming sessions are saved with your history and measured here on their own. They never add to active minutes, active days, your weekly goal, streaks or either alert, because this build scor |
| 54 | esports button opens the log preset to Esports | pass |  |
| 55 | esports note appears in the dialog | pass |  |
| 56 | esports entry does not change total minutes | pass | 180 min -> 180 min |
| 57 | esports entry does not change active days | pass | 4 / 7 -> 4 / 7 |
| 58 | esports entry does not change goal progress | pass | 180 / 300 min/60% -> 180 / 300 min/60% |
| 59 | esports entry does not change either alert | pass |  directions_run No activity logged for 3 days. Time to move! Log now flag You're 120 minutes short of this week's goal.  |
| 60 | esports entry is still recorded in history | pass | 7 |
| 61 | tracked total now includes 90 more minutes | pass |  |
| 62 | esports panel picks up the new session | pass |  |
| 63 | trend and best day unchanged by esports | pass | 65 min |
| 64 | physical entry raises the total to 200 | pass | 200 min |
| 65 | physical entry raises active days to 5 | pass | 5 / 7 |
| 66 | physical entry changes the shortfall alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 67 | physical entry clears the inactivity alert | pass |  check_circle Great job moving today! Your activity log is up to date. flag You're 100 minutes short of this week's goal.  |
| 68 | state persists after reload | pass | 200 min / 8 |
| 69 | deleting both restores 180 min | pass | 180 min |
| 70 | edit recalculates the total | pass | 195 min |
| 71 | edit keeps the record count | pass | 6 |
| 72 | search narrows the history | pass | 1 |
| 73 | clear filters restores all rows | pass | 6 |
| 74 | demo banner clears the sample week | pass | 0 min |
| 75 | cleared log is empty again | pass |  |
| 76 | ?demo=1 loads the sample week from a link | pass | 180 min |
| 77 | ?demo=1 cleans the URL | pass |  |
| 78 | logo links to the homepage | pass |  |
| 79 | menu button exists | pass |  |
| 80 | menu opens with every section | pass | 15 |
| 81 | menu carries the tutorials | pass |  |
| 82 | menu has no admin entry | pass |  |
| 83 | menu marks the current page | pass |  |
| 84 | menu carries the data actions | pass |  |
| 85 | menu closes on a second click | pass |  |
| 86 | homepage loads clean | pass | [] |
| 87 | homepage explains how esports works | pass |  |
| 88 | homepage offers demo and fresh starts | pass |  |
| 89 | an internal link shows the preloader before navigating | pass |  |
| 90 | homepage demo button opens the dashboard with the sample week | pass | 180 min |
| 91 | homepage fresh button opens an empty log | pass | 0 min |
| 92 | ?reset=1 empties the log | pass | 0 min |
| 93 | mobile loads with no console errors | pass | [] |
| 94 | mobile starts empty too | pass | 0 min |
| 95 | mobile empty state offers the demo | pass |  |
| 96 | mobile demo load: 180 min | pass | 180 min |
| 97 | mobile demo load: 4 / 7 days | pass | 4 / 7 |
| 98 | mobile demo load: 180 / 300 min | pass | 180 / 300 min |
| 99 | mobile: exact inactivity alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 100 | mobile: exact 120-minute shortfall alert | pass |  directions_run No activity logged for 3 days. Time to move! flag You're 120 minutes short of this week's goal.  |
| 101 | mobile: esports card explains the rule | pass |  |
| 102 | mobile: esports card counts the session | pass |  |
| 103 | mobile esports button presets the category | pass |  |
| 104 | mobile: esports entry leaves total unchanged | pass | 180 min |
| 105 | mobile: esports entry leaves active days unchanged | pass | 4 / 7 |
| 106 | mobile: esports entry leaves alerts unchanged | pass |  |
| 107 | mobile: esports entry is visible in history | pass |  |
| 108 | mobile edit opens with the record loaded | pass | 45 |
| 109 | mobile: editing the esports row leaves the physical total at 180 | pass | 180 min |
| 110 | mobile: editing a physical row recalculates the total | pass | 195 min |
| 111 | mobile delete removes the row without an error | pass | 7 -> 6 |
| 112 | mobile delete raised no console error | pass | [] |
| 113 | mobile custom category reveals a title field | pass |  |
| 114 | mobile custom entry is saved | pass |  |
| 115 | mobile: no horizontal overflow | pass | 0 |
| 116 | fresh phone: total is 0 min | pass | 0 min |
| 117 | fresh phone: 0 / 7 active days | pass | 0 / 7 |
| 118 | fresh phone: goal is 0 / 300 min | pass | 0 / 300 min |
| 119 | fresh phone: demo banner hidden | pass |  |
| 120 | easy mode switches on | pass |  |
| 121 | easy mode shows a plain summary | pass |  |
| 122 | easy summary states the real numbers | pass |  |
| 123 | language picker lists every language | pass | 7 |
| 124 | language switch marks the page Hindi | pass |  |
| 125 | language switch translates the alert | pass | 
          
            
              directions_run
              3 दिन से कोई गतिविधि दर्ज नहीं है। चलिए शुरू करें!
  |
| 126 | language switch translates the menu | pass | homeहोमdashboardडैशबोर्डsports_soccerMulti-sportssports_esportsईस्पोर्ट्स लॉग और गेम्सpublicदुनिया भर की गतिविधियाँtuneग |
| 127 | Hinglish is applied | pass | 
          
            
              directions_run
              3 din se koi activity  |
| 128 | language choice persists across a reload | pass |  |
| 129 | easy mode switches off again | pass |  |
| 130 | coach plan offers sessions | pass | 3 |
| 131 | logging a planned session changes the total | pass | 180 min -> 240 min |
| 132 | automation panel lists live states | pass |  |
| 133 | weekly report is generated | pass | # FitStreak weekly report

Week covered: 2026-12-07 to 2026-12-13
Active minutes |
| 134 | weekly report keeps esports separate | pass | # FitStreak weekly report

Week covered: 2026-12-07 to 2026-12-13
Active minutes: 240 of 300 (80%)
Active days: 5 of 7
Streak: 1 day(s)
Best day: 65 min on 2026-12-08
Average energy after sessions: 4. |
| 135 | admin console loads clean | pass | [] |
| 136 | admin console shows dataset stats | pass |  |
| 137 | admin console has every workflow tab | pass | 6 |
| 138 | admin health checks ran | pass |  |
| 139 | admin records tab lists the dataset | pass | 7 |
| 140 | admin can change the weekly goal | pass | 420 |
| 141 | admin import previews before writing | pass |  |
| 142 | admin audit log records the goal change | pass |  |
| 143 | admin can reload the demo week | pass |  |
| 144 | admin console has no horizontal overflow | pass | 0 |
| 145 | esports note loads clean | pass | [] |
| 146 | esports note opens in Hindi when no language has been chosen | pass |  |
| 147 | the note follows a chosen language | **FAIL** |  |
| 148 | the note says which language its sourced text is in | pass |  |
| 149 | the note is back in Hindi when Hindi is chosen | pass |  |
| 150 | esports note has at least ten references | pass | 11 |
| 151 | every reference is an external http link | pass |  |
| 152 | the note states the IOC status honestly | pass |  |
| 153 | FAQ loads clean | pass | [] |
| 154 | FAQ answers at least ten questions | pass | 13 |
| 155 | FAQ explains why esports is not counted | pass |  |
| 156 | esports-directory/EsportsDirectory.html at 1440px loads clean | pass | [] |
| 157 | esports-directory/EsportsDirectory.html at 1440px has no overflow | pass | 0 |
| 158 | esports-directory/EsportsDirectory.html at 1440px has the section menu | pass |  |
| 159 | esports-directory/EsportsDirectory.html at 1440px logo links home | pass |  |
| 160 | esports-directory/EsportsDirectory.html at 390px loads clean | pass | [] |
| 161 | esports-directory/EsportsDirectory.html at 390px has no overflow | pass | 0 |
| 162 | esports-directory/EsportsDirectory.html at 390px has the section menu | pass |  |
| 163 | esports-directory/EsportsDirectory.html at 390px logo links home | pass |  |
| 164 | global-discovery/TraditionalGlobalDiscovery.html at 1440px loads clean | pass | [] |
| 165 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has no overflow | pass | 0 |
| 166 | global-discovery/TraditionalGlobalDiscovery.html at 1440px has the section menu | pass |  |
| 167 | global-discovery/TraditionalGlobalDiscovery.html at 1440px logo links home | pass |  |
| 168 | global-discovery/TraditionalGlobalDiscovery.html at 390px loads clean | pass | [] |
| 169 | global-discovery/TraditionalGlobalDiscovery.html at 390px has no overflow | pass | 0 |
| 170 | global-discovery/TraditionalGlobalDiscovery.html at 390px has the section menu | pass |  |
| 171 | global-discovery/TraditionalGlobalDiscovery.html at 390px logo links home | pass |  |
| 172 | sports-customization/SportsCustomizationDashboard.html at 1440px loads clean | pass | [] |
| 173 | sports-customization/SportsCustomizationDashboard.html at 1440px has no overflow | pass | 0 |
| 174 | sports-customization/SportsCustomizationDashboard.html at 1440px has the section menu | pass |  |
| 175 | sports-customization/SportsCustomizationDashboard.html at 1440px logo links home | pass |  |
| 176 | sports-customization/SportsCustomizationDashboard.html at 390px loads clean | pass | [] |
| 177 | sports-customization/SportsCustomizationDashboard.html at 390px has no overflow | pass | 0 |
| 178 | sports-customization/SportsCustomizationDashboard.html at 390px has the section menu | pass |  |
| 179 | sports-customization/SportsCustomizationDashboard.html at 390px logo links home | pass |  |
| 180 | onboarding-tutorial/OnboardingTutorial.html at 1440px loads clean | pass | [] |
| 181 | onboarding-tutorial/OnboardingTutorial.html at 1440px has no overflow | pass | 0 |
| 182 | onboarding-tutorial/OnboardingTutorial.html at 1440px has the section menu | pass |  |
| 183 | onboarding-tutorial/OnboardingTutorial.html at 1440px logo links home | pass |  |
| 184 | onboarding-tutorial/OnboardingTutorial.html at 390px loads clean | pass | [] |
| 185 | onboarding-tutorial/OnboardingTutorial.html at 390px has no overflow | pass | 0 |
| 186 | onboarding-tutorial/OnboardingTutorial.html at 390px has the section menu | pass |  |
| 187 | onboarding-tutorial/OnboardingTutorial.html at 390px logo links home | pass |  |
| 188 | legal-terms/TermsOfService.html at 1440px loads clean | pass | [] |
| 189 | legal-terms/TermsOfService.html at 1440px has no overflow | pass | 0 |
| 190 | legal-terms/TermsOfService.html at 1440px has the section menu | pass |  |
| 191 | legal-terms/TermsOfService.html keeps legal text in English with a note when translated | pass |  |
| 192 | legal-terms/TermsOfService.html at 1440px logo links home | pass |  |
| 193 | legal-terms/TermsOfService.html at 390px loads clean | pass | [] |
| 194 | legal-terms/TermsOfService.html at 390px has no overflow | pass | 0 |
| 195 | legal-terms/TermsOfService.html at 390px has the section menu | pass |  |
| 196 | legal-terms/TermsOfService.html at 390px logo links home | pass |  |
| 197 | legal-privacy/PrivacyPolicy.html at 1440px loads clean | pass | [] |
| 198 | legal-privacy/PrivacyPolicy.html at 1440px has no overflow | pass | 0 |
| 199 | legal-privacy/PrivacyPolicy.html at 1440px has the section menu | pass |  |
| 200 | legal-privacy/PrivacyPolicy.html keeps legal text in English with a note when translated | pass |  |
| 201 | legal-privacy/PrivacyPolicy.html at 1440px logo links home | pass |  |
| 202 | legal-privacy/PrivacyPolicy.html at 390px loads clean | pass | [] |
| 203 | legal-privacy/PrivacyPolicy.html at 390px has no overflow | pass | 0 |
| 204 | legal-privacy/PrivacyPolicy.html at 390px has the section menu | pass |  |
| 205 | legal-privacy/PrivacyPolicy.html at 390px logo links home | pass |  |
| 206 | legal-ip/IntellectualProperty.html at 1440px loads clean | pass | [] |
| 207 | legal-ip/IntellectualProperty.html at 1440px has no overflow | pass | 0 |
| 208 | legal-ip/IntellectualProperty.html at 1440px has the section menu | pass |  |
| 209 | legal-ip/IntellectualProperty.html keeps legal text in English with a note when translated | pass |  |
| 210 | legal-ip/IntellectualProperty.html at 1440px logo links home | pass |  |
| 211 | legal-ip/IntellectualProperty.html at 390px loads clean | pass | [] |
| 212 | legal-ip/IntellectualProperty.html at 390px has no overflow | pass | 0 |
| 213 | legal-ip/IntellectualProperty.html at 390px has the section menu | pass |  |
| 214 | legal-ip/IntellectualProperty.html at 390px logo links home | pass |  |
| 215 | legal-disclaimers/Disclaimers.html at 1440px loads clean | pass | [] |
| 216 | legal-disclaimers/Disclaimers.html at 1440px has no overflow | pass | 0 |
| 217 | legal-disclaimers/Disclaimers.html at 1440px has the section menu | pass |  |
| 218 | legal-disclaimers/Disclaimers.html keeps legal text in English with a note when translated | pass |  |
| 219 | legal-disclaimers/Disclaimers.html at 1440px logo links home | pass |  |
| 220 | legal-disclaimers/Disclaimers.html at 390px loads clean | pass | [] |
| 221 | legal-disclaimers/Disclaimers.html at 390px has no overflow | pass | 0 |
| 222 | legal-disclaimers/Disclaimers.html at 390px has the section menu | pass |  |
| 223 | legal-disclaimers/Disclaimers.html at 390px logo links home | pass |  |
| 224 | admin/AdminConsole.html at 1440px loads clean | pass | [] |
| 225 | admin/AdminConsole.html at 1440px has no overflow | pass | 0 |
| 226 | admin/AdminConsole.html at 1440px has the section menu | pass |  |
| 227 | admin/AdminConsole.html at 1440px logo links home | pass |  |
| 228 | admin/AdminConsole.html at 390px loads clean | pass | [] |
| 229 | admin/AdminConsole.html at 390px has no overflow | pass | 0 |
| 230 | admin/AdminConsole.html at 390px has the section menu | pass |  |
| 231 | admin/AdminConsole.html at 390px logo links home | pass |  |
| 232 | tutorials/Tutorials.html at 1440px loads clean | pass | [] |
| 233 | tutorials/Tutorials.html at 1440px has no overflow | pass | 0 |
| 234 | tutorials/Tutorials.html at 1440px has the section menu | pass |  |
| 235 | tutorials/Tutorials.html at 1440px logo links home | pass |  |
| 236 | tutorials/Tutorials.html at 390px loads clean | pass | [] |
| 237 | tutorials/Tutorials.html at 390px has no overflow | pass | 0 |
| 238 | tutorials/Tutorials.html at 390px has the section menu | pass |  |
| 239 | tutorials/Tutorials.html at 390px logo links home | pass |  |
| 240 | notes/EsportsNote.html at 1440px loads clean | pass | [] |
| 241 | notes/EsportsNote.html at 1440px has no overflow | pass | 0 |
| 242 | notes/EsportsNote.html at 1440px has the section menu | pass |  |
| 243 | notes/EsportsNote.html at 1440px logo links home | pass |  |
| 244 | notes/EsportsNote.html at 390px loads clean | pass | [] |
| 245 | notes/EsportsNote.html at 390px has no overflow | pass | 0 |
| 246 | notes/EsportsNote.html at 390px has the section menu | pass |  |
| 247 | notes/EsportsNote.html at 390px logo links home | pass |  |
| 248 | notes/FAQ.html at 1440px loads clean | pass | [] |
| 249 | notes/FAQ.html at 1440px has no overflow | pass | 0 |
| 250 | notes/FAQ.html at 1440px has the section menu | pass |  |
| 251 | notes/FAQ.html at 1440px logo links home | pass |  |
| 252 | notes/FAQ.html at 390px loads clean | pass | [] |
| 253 | notes/FAQ.html at 390px has no overflow | pass | 0 |
| 254 | notes/FAQ.html at 390px has the section menu | pass |  |
| 255 | notes/FAQ.html at 390px logo links home | pass |  |
| 256 | no dead links to removed pricing screens | pass |  |
| 257 | the app never links to the admin console | pass |  |
