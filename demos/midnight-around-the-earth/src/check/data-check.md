# Data check

Source: IANA tzdata 2026f, Natural Earth, zone.tab. Small places missing from Natural Earth, such as Kiritimati and Eucla, use coordinates from IANA zone.tab or entered by hand, with rounded populations.

## 23 places: local midnight and first firework

| Place | IANA zone | Offset (IANA) | Expected | Midnight UTC | Clock on screen | Midnight in the film (s) | First burst (s) | Delay (UTC minutes) | |
|---|---|---|---|---|---|---|---|---|---|
| Kiritimati | Pacific/Kiritimati | +14.00 | +14.00 | 2026-12-31 10:00 | 10:00 | -0.853 | -0.853 | 0.0 | OK |
| Chatham Islands | Pacific/Chatham | +13.75 | +13.75 | 2026-12-31 10:15 | 10:16 | 0.629 | 0.725 | 1.8 | OK |
| Auckland | Pacific/Auckland | +13.00 | +13.00 | 2026-12-31 11:00 | 11:01 | 2.133 | 2.164 | 1.3 | OK |
| Sydney | Australia/Sydney | +11.00 | +11.00 | 2026-12-31 13:00 | 13:00 | 4.267 | 4.299 | 0.1 | OK |
| Adelaide | Australia/Adelaide | +10.50 | +10.50 | 2026-12-31 13:30 | 13:30 | 7.402 | 7.404 | 0.2 | OK |
| Eucla | Australia/Eucla | +8.75 | +8.75 | 2026-12-31 15:15 | 15:22 | 8.659 | 8.750 | 8.0 | OK |
| Tokyo | Asia/Tokyo | +9.00 | +9.00 | 2026-12-31 15:00 | 15:00 | 8.480 | 8.480 | 0.0 | OK |
| Shanghai | Asia/Shanghai | +8.00 | +8.00 | 2026-12-31 16:00 | 16:01 | 9.173 | 9.186 | 1.1 | OK |
| Kathmandu | Asia/Kathmandu | +5.75 | +5.75 | 2026-12-31 18:15 | 18:16 | 10.877 | 10.898 | 1.4 | OK |
| Mumbai | Asia/Kolkata | +5.50 | +5.50 | 2026-12-31 18:30 | 18:31 | 11.093 | 11.112 | 1.3 | OK |
| Kabul | Asia/Kabul | +4.50 | +4.50 | 2026-12-31 19:30 | 19:30 | 11.868 | 11.873 | 0.5 | OK |
| Tehran | Asia/Tehran | +3.50 | +3.50 | 2026-12-31 20:30 | 20:33 | 12.550 | 12.593 | 3.9 | OK |
| Istanbul | Europe/Istanbul | +3.00 | +3.00 | 2026-12-31 21:00 | 21:00 | 13.067 | 13.090 | 0.1 | OK |
| Berlin | Europe/Berlin | +1.00 | +1.00 | 2026-12-31 23:00 | 23:02 | 17.067 | 17.107 | 2.5 | OK |
| London | Europe/London | +0.00 | +0.00 | 2027-01-01 00:00 | 00:01 | 18.133 | 18.158 | 1.4 | OK |
| Praia | Atlantic/Cape_Verde | -1.00 | -1.00 | 2027-01-01 01:00 | 01:04 | 19.200 | 19.271 | 4.5 | OK |
| Rio de Janeiro | America/Sao_Paulo | -3.00 | -3.00 | 2027-01-01 03:00 | 03:00 | 20.907 | 20.911 | 0.3 | OK |
| St. John's | America/St_Johns | -3.50 | -3.50 | 2027-01-01 03:30 | 03:35 | 21.318 | 21.391 | 5.3 | OK |
| New York | America/New_York | -5.00 | -5.00 | 2027-01-01 05:00 | 05:00 | 22.933 | 22.952 | 0.1 | OK |
| Vancouver | America/Vancouver | -7.00 | -7.00 | 2027-01-01 07:00 | 07:03 | 26.667 | 26.710 | 3.8 | OK |
| Taiohae | Pacific/Marquesas | -9.50 | -9.50 | 2027-01-01 09:30 | 09:33 | 28.192 | 28.226 | 3.3 | OK |
| Honolulu | Pacific/Honolulu | -10.00 | -10.00 | 2027-01-01 10:00 | 10:01 | 28.533 | 28.549 | 1.1 | OK |
| Pago Pago | Pacific/Pago_Pago | -11.00 | -11.00 | 2027-01-01 11:00 | 11:00 | 29.600 | 29.605 | 0.1 | OK |

Result: 23/23 OK.

## All 7308 places

The first burst comes between 0.000 s and 0.160 s after the local midnight, never before it. Different midnights: 37.

## Sun and the day and night line

Compared with an independent almanac formula, the Sun in the renderer is off by at most 0.003 degrees in declination and 0.002 degrees in longitude.

| Place | UTC hour (from 2026-12-31) | Sun altitude |
|---|---|---|
| McMurdo, Antarctica | 11 | +12.4° |
| South Pole | 16 | +23.1° |
| Punta Arenas | 27 | -10.4° |
| Reykjavík | 24 | -46.2° |
| Sydney | 13 | -31.4° |
| New York | 29 | -72.3° |

Antarctic research stations are left out, because the Sun is still up there at midnight.

Note: Urumqi uses local UTC+6 time as listed by IANA, although official time in China is UTC+8.
