/* Sistema VB ONG · Mejoras de Vincular Business (2026-12-24), iguales a las de la demo de ONG y al resto de los sistemas:
   1) barra superior con los mismos botones e íconos · 2) menú lateral que se pliega solo o queda fijo · 3) asistente con voz.
   Es una capa: no cambia dispensas, donaciones, caja, pacientes ni datos. El asistente sólo LEE lo que ya está en pantalla para
   ese usuario (mismos permisos y módulos); no muestra historias clínicas ni da indicaciones médicas. Las respuestas se arman en
   el equipo. Si se usa el micrófono, el audio lo pasa a texto el servicio de voz del navegador. */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM || !CM.VIEWS || g.__vbMej) return; g.__vbMej = 1;
  var esc = CM.esc, IM = {"🔍": "data:image/webp;base64,UklGRogEAABXRUJQVlA4WAoAAAAQAAAANwAANwAAQUxQSLIBAAABkEPbtqk957dtu/pj27ZT2eicVLZZpbRt27bN3+b77g7fPfcEdURMAP3XR6bXrhbjLK3essfl+Nl6ta6Vixj3MR9gP3e6n4zumdAvGuNkznsneK+Gm4p6CUYFADlVzER/Bn9JdRN+r8GtAOTHGzgMs0/d2QbApAPAIi7fAiOoBKwkphkwrIBdPG75AhyRLF1hXAHTWHaZqwQes2SZA+DwYQiGzEYM9SRYwECGLhIqgGkMfSVUAgsZegqZxdBSggWMY0iRAKAzg0u5jAQGuiUilzgnmVPAJpZoZQxAUxY6LuCtE091Za4/MW83dt+JKzjPUGW7eD8mauYwc2pc0wAuGqZMPJnWKZb4Ryu+p7sOrO9jgDqXMjmyFQBYB5zZKP4qy8tc/DYjgI2o5zut7LFHYTPDn4+cWu8vsVFxto9rnLKDDH8+InKpOXzF9qM7145t7EFEK2A/w9+E7jENZAaKOaKDDH8pi7Tw0VlImqWF7UJou57DU4jPXS2MEEIhN7VWS6GAKzpzxVDgNY22cijwmq3PJDnwmg01VBQFnv+NWkjC3ca/AqAud6Y/MLF5o1CyCVZQOCCwAgAAMA8AnQEqOAA4AD49HIlDIiGhGAsFACADxLQAZVjgX9cbHwD4M5Oc53ZFON2wHmA8270e+cz1B+8a/3jzlc0WOeRwMTn1kZx4RsS99bzW7ZXVkAGJBl51lbas+GchJ5DRYcutyRJMc3jiTHndkkyArsJ8J3cXSaW4Y3bW/c+LOZ6EwAD+/ddlPC6kpFZhdNvVNKufeoxXxYTfkeVWbp1IAF0JdT/W/jBx9q4yd8QZHAXaKhFmzYQKf5zsEiLhvkDtqqUErXy3WoicNqjeMnjYbijru7d3cq0jvYWmEAwdnlbvRksst0X16taIpeMwpM/tt/BAGPj0rlSkb1edJgWF8df/l1oc/N0fH4L+zv+wGms/oI2u9QfImEaxmpo9vRULhEtliFKpklBzPT8iBhU/3PA0dm5hemtM/5PgZi6ZgyobDiS0zve3GA2Ym/4+YS0DwOQ7PxvhuUh9Z9ry2fC9Z9baDxcqACOFc9xM7XEQv6WvP3P2i86EN8sp1KamubfPERe/z2bxhx580tyfaGQNfxqIIgXV5nidnQd0/NXv27TM+faI9hc7wBx410aWwMMOH7v/zXh3Xo/8Tv1Qi5EVDuZSW0sddqeKEEQx5X9za0tPxhncHKhIqv6Vu9qi9YsCeqg09v5a9b4ZdtT+eCjpE8pOmY4F7AvSBC5ZdItikxXPS8EJurF+5ubH5HxzLfKSOaY1IH5nfzYHXykjgGK5kSvLNmVbg3DsnY2SSA4XhNf/GIlzKPE2qDLU0ejL0UZPuKbKEBHvWrT60QePJk6mPir+fgT4I1uulf0pX0mIBdtQu6SvD89FCOHAmXq91PSlCyLf1fAGMd6Di8m50pJbac+ES4bbp+1b1lSGwiafwpRkHfVVlPn1rhOVIHOhRm+3dCqurT9drlDnrGel7AAAAA==", "🔔": "data:image/webp;base64,UklGRgQEAABXRUJQVlA4WAoAAAAQAAAANwAANwAAQUxQSI8BAAABkCwAkCE7s8+2beNkK8nNM/kC82Tbutm2bdt5tm37VThTVRNcI2IChP/BEMlCHeMGodhSFdcAYLIqHgPAPE4GSbM37dm5ZlI4s4ijHfDbXk7O50HpJCYjGkHxFw8WE/sBsdqfQUo/oFZLscZENrWAnLV8lSvNfkA/u329hsJ3EK9xx2F/iq1AePHwBIpSiszDywg8gLL18CktPIkETl/xxdtIc/eKiHeP5sOVNWiaRprSK1c1WJ5A23HlqReWSAS3nkpYG6hePt2IdZcq++l9JE0jVfXTDDccT6Duepoh4Yhk8CpjK84GuoyM5zh36UoyKh1RGukaMiolDE+g78mo3IEhMoDsyncYOziUVnbaKNOv4tBa2TVW2RLgOJzz/vm90QpGDLD4ZUewrMAWYJxnLsO+BFhf1frdbWA8V5ANnFtM1AITVLNSNdv+Optl5RcVFRXVDQ4O9PX2dHd1drS3tbY0N8saavh9xdoZM2bMmOL5C+zDMoZFgfej3wwvErgva/0pd4ygwlFz58QK/4EAVlA4IE4CAACwDgCdASo4ADgAPjkWiEMiISEa/F2YIAOEtABkhrx/ANZW8Bx6+yo5nzZ/0D2Z+JzuAP2G/un9m96r0S+gB+zPWS+gB5V36q/AV+2f7Xe02BhxZgK5rbWnuj+i7W4XWhZ/hdtbJSFc2OBzxPQzw0GEm7gA3iy+b3LEK9Ws9YAA/vuB//+ps//1LJ//6iqNxfTva++8XbizVHf/PfDajgq0O/9qP4LX8NCHIn2jUaKC0cTYQoZxE7V1N6OyQfvUHKs/Y5rMnQuu9UN2uP85jvNjMtKP/fAI+J6TvIAx5bT4y8A9f2OKTN3lPngL/zIdBwJpEhcvvv/VC3IniZVvlvqWl78IekNBdLuOtVaIHfnHkX5ydSOcw6bq0eNJ7WSGW//2wN3re+H5J3e5SI/8fvRNTjprJfgbeVnBJ5ct/cA9XpxeuX28H0LooLqpE/rxDNH//LO5TmY9Z+dMZ9bvULkeBud8tYJEc8JTgM3F3xahzht9z78WS5KasuSy1CRZLB+v/ZNLa3Y0OyeCJcZSugW4jDbTnooBVMvbFTWY/JIvM49fdl2gvlOMKOw93PH6qZigVA3/rJ4ROdlgWV4bvAoLURX2H+zzkZscFI6zoSMFQPjPCn6QFQojoqkLYsqgng2GIC8Gwu47R+u6BAV0xS85t1fp3OT8ff2GqZ8XHBX/l69mhxfmUGZVDMhMD+/+c7i83RCP/Gv6JMP8xQ6bI6qvXpwoWcj4d8VjidYzzTCRfr6o+IV/CtcVmeUXP+ZbyZ6ZXcum4jOJkfSWF5gAAA==", "✨": "data:image/webp;base64,UklGRsQEAABXRUJQVlA4WAoAAAAQAAAANwAANwAAQUxQSP8BAAABkARJtmlbffG+bdu2bdu2zZFt27Zt/5Ft2/73+fTgnK3zOYyICcB/7gRLUqqlTeKKoZyo4lvNiGFuuMj7Kr1IsrS5VBaZQ85z17bBXC+Sw+VK0B6IYyjbxJ8kQ+bmkZnrwNZGkh20KDyWXuB77bTTSBXKthaUoXMgpgmU3hLqELG/pkcwTcB6RoDEp0heTgHJ+6JlhlCPZBdIZqf4rddQ1GCGx5UZIMGihnCaVyB7VGa8qQbsLhM7VOa2KWSBbHdKlzIlXeG73IP0bimyOIKKP+YXMefPOPwutV7tGcdIrAb7wqn925zM2hL2u0mzkduL6ol7ji4crqUT3RiRSscIV7Ccgufg48QoZrkhkEChJDkEGBZmLtASivPJCwBSzPxq5uWwJFD0vCStNAAQvdNlbdaxxkFQLkSSPWwAci36quPZmAzQOdx2SABEa/9G5WQlL7RmeWmLqC4CkjyX2+eDTn/9PaF0vtwjlgAt5LJBZ/snlP4y1u8U7afMXeiMb1G1rhPOy0zS4t2r8iiVYJJMfi1A4RU/RZGHG/khzC3xyqMJiDso3GF+Gki/EC2FwUW2Bx7IrxGVN1HXNhmKpQVffCZiBUiWUMEbpw0wuoN86VVa4VTBTGNyFpSzWbaPXjNR30TmVcM92zwYzl4OGluTDEtjSvOE0C/18Gt68Z8VAFZQOCCeAgAAUBEAnQEqOAA4AD49FopDIiEhGfmeqCADxLYBjABWz6TZpd0/tD3k9WelFcpf7vpAeYB+kHTJ/Yz1Afrl+3foze4D0AP51/gPU59QD0APM8/2v7afAZ+2n7fe0PmEv0AU4bwSGT1ZHLiMKZQDNrSqrrwjYOwYbZfrEh33/qa99R3VQDZihlzu4vwPg2eUt/LzK9AAAP73s6LLGPx9UYPqzgo78FjPtUWSIuetOfwzlXRovOMxlprgxzKHZhO1PyYQf/4czfeKYImxZm2gtGc9HzYrziJXO7E2RA3/hITzWFARVXxxEW2IUR0yVWCMsFrigotnnr/6KViN/Fb3QJMcGlFFGbcILhSA1kZKh1uVO7EPwmAjbzApCydJ2Co3kF8ufshNQLSlbut5U4b1OPCTKcmhYNBJ6ZC541qRJVhKEllow+KVrqkHO6Ci+9POGFVnqmF50WeARjCQ2V9KwJuOnqpD6vEmxlENV4FlZexpMwsKZue65VYP/+nYAb1UyFqI8HXDI2yWyUZHesxVExkVlNmf+r/7C3+j/YSQsOEn7/kF7TOt2VkWJknI5tWLKbP5GoTEIPg8iSfKeFXJ/mfb3bMB8BFXyikRwZ620ffI7/ga29PNe7ovM02yVDuSMGafbfpMMNKzehZHvhudcVTvAaBi87X1nRXER/obrtbDfRlBrV6XO3L3AyUIG/UUQz821dt0AhsJw5/8ABm8HlAd/9mFhyfrccFVK/JT/e6qJ0bb3De4s+mKPyLHPT6y2NW/+ezgoR/8dff//55XURKkg6VK8GPdR9J15Zj3RIv8OP//FqSryb4+PON7pd5yLCkn0fiH/6fP//IPj0EMRy0Bn+qwXGSFIANxZtlH/QJ+VdslWC4J6XHZvyskAAAAAA==", "🌙": "data:image/webp;base64,UklGRogDAABXRUJQVlA4WAoAAAAQAAAANwAANwAAQUxQSGUBAAABkEPbtqk957dV2baRpLZtq7KdyrZd2bZt27aN9+3gXZ24i4gJoP+wpTv/LG+xz/Wn8H4BXPb9GSKPAbji/BMkLASAnT9B3OQfMJJf7Cibz1nsooba4Ca7sPF2aMstbqbgIbf0eQK0YVa0TXSSWaWLoi++vJq9E6EPK6dxkNzKKma7zD1W5Z7JfGY1AdL+jJKuy+UxGgD52nzibitUY+O8GIql2NR3qCRxyXwCRcudSfgNqD4nnuFnoXycR94tqI9l0fI91B3pDJI2Qud1Mh4x5iO0DpKadmF8topT6ZWfoPe1l9RtAJfmts9xsgku2XP9M2gfT9I9Yf/pzaNb9z/C6GMPOTpsx9DRmBSzPnBZTsrtLR6XPNRoJIv7kaRzCYOHmaR3gmXqegLp7vDJzHZ/0p99ysCbAWS2/1tN1vIYMu0+9IGG98tziWXNVXcsmde7ewcR36BWg2dv2LF99bQepVzp7xwAVlA4IPwBAADQDQCdASo4ADgAPjkYiUMiIaEY/HZIIAOEtABmwPYtDsgcq7zJ3u5yEssLfxOekt5gPOW9CnlHdYj6EHlhfsl8Df7h/sB7U2OABmW3voRuFwZVq/VgPGyeRncKqvAkFUnrSfB4WeRs+elYtJYrziIImOXQvruoAAD+/u6qO//SnDrS85XbH0XrMbMRfaOGvDPg6txEI3h//i4oK4ABbmbRf6gG///0x7tu/oDjFvt6iJvcO1KHoEXA88GJ2+JilojlrX/81KB9/2MvGQQRks1GajooC//hr8siSj57A5ojw3A9nHSOPALI2D+/EVBIG7UrEMNxJ8TPci1aHmqmPvPc1EtlSpxHXJKk34xXS7RyC8bt/245WTudK1KsT9E/OsdI0Y0sZz3RN4UlR0U2FosPPjrL2ulxwQWYD3+/7eunj/smt5NM4bKYNzEnUa/hs3LgezkH6Tk4j59zM4m0U01UpVL/+7CtpH6Cgs1ztZ2zMtEtSyQnC01nxNJuMC3zGr+JFgBFeyuJRVQBWE3J9+hdxh01Z4blA9LDMuA8BajPhCvofRvsswbvP+iAp4PBRIDZDb3X+u2RPvujVnRGOD7/8mjdsS5gfaRfc/VRu/VnSE/qL+tMb3cFH21P8vVK1ycL0tP9vP+QrBtwzSOsO2QP1KJzyfAf/7g0QAAA", "🌐": "data:image/webp;base64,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", "☀️": "data:image/webp;base64,UklGRloEAABXRUJQVlA4WAoAAAAQAAAANwAANwAAQUxQSG0BAAABkEPbtqk957dtu7Rt24rT26Vt27ZtOyltVLbzTnTvf++O2oiYAPr3Txm5al7Jb+C6iX++44dme5F//dYHbB2LH1tDdLn16cuL/V3TVrPsrYrKGZc/vz9coWMJ652qrjvr7qvsirbnqtwMbZypKJL1D1KUDzBEUUeA4WrszwI88lEQPvgOI74YE9EOt21fGfXr8UAZp9uM/DZEYjtjXxOZfwRjT0EyozcJYuCKBWavwT7YCmgh2GoSuz2CeuYrQXkGUjVJnwS6TPKHgW7KxX8G4h4y9tcY+UOMxEjGviXxCMzwErgzet1vkyGge2DPLUSDwYaR2PII1CVrCbJd/hXG2OVA8mHTn0F8OpBG7bd5DPDUj5SOAVhGajsAjFGUCNBbkStAiSK6pe2pmaqu2gaS8uGGnuWkMXfPB746rTxwgtT65C4HXxhfb3UlvaZ29PNsicMmBG1xWHDTm8DdDv9inzfBmxRPXjs+h/4DAQBWUDggxgIAANASAJ0BKjgAOAA+PRiLRCIhoRQKBqggA8S2AEJinx9x/FzmfOIu6uTj8yv6H7RO0B5gHOR/ab+3ewD9bP1093L8QPcT5s3+A9ID2LP6B6gH7HemR+uXwKftV6Xv//6wD//g8MsiW5qEM/8zrSxMLcWD8a5kqGK6P9A+fYcMqEvMyqSeaQie+05yHKJNQVL1lfF2W0xE7+R68aSXFrWN+AD+//Es/Yw+BMRdIOQIacYxekFcuRuSc+bcRUJqhHpqot9T63pSOikI1re3eve0EvhdWjnjpHK4vjsoHehjLUHjn7GF7BSWCNq5khf6iW99QqrS1SabI4GHRCgZAy8QOryhYNobbDWAbAiP/BE9QHpD9/MBHJ5xYqYvxbv6D9LcxKqsktUHo9y/vel2Bv8Wa613VVor58YDq8Rq6qNnHS8R0W6uNrt726t9g9/zF86OGblzfE9kuKlBtvU0dQyXcuG12+d4A0GGFq/Prmnxg9GuuSpK8A+6Kks//9fdSc9AtFRB4WeT7TQOT3zPLdejRZO/w14iXStsGwTKZzAOjq5Axs/sf/1tY/wnv3Ez/JDsELXdvxcddDrA5lff9YBPVf4g1yMnpPENEl2Dk+HLzPbmErVMmEf/6j/R88UVwJ0RRTIHID+vsriZOPNV9Lh7YiFPcLRpP/F2Mn8d7LICVetpQ3HmRqVRx7ti41ngjAjE+Vg7EGg5DjX0h0a6hLFNaBZ4U9iiFC0Mw/Bhcu+hlpcV+0rLsG/WxqfvMY98gPLziY/71D///1XFhl04ONZRdeV56teOcZC757wA8gaut/JCxjW7SFMhplHji3vGi+0IpH8T1eH/MlfuMsFPE3/O2w+5gAkgmp3R8A5XiFyTWmToyT56jHM1uzFgNdilPhkS+D8+vjliWxny/+LpWpMo5B1TMSOt4CzLaXLbpcjLvCelciPUQAAA"};
  function im(e) { return IM[e] ? '<img class="mj-e" src="' + IM[e] + '" alt="' + e + '">' : e; }
  function pub() { return d.body.classList.contains('pub'); }
  function PC() { return g.innerWidth >= 900; }
  function guarda(k, v) { try { g.localStorage.setItem(k, v); } catch (e) { /* nada */ } }
  function lee(k) { try { return g.localStorage.getItem(k); } catch (e) { return null; } }

  var N = 'body.mj-auto:not(.pub) .side:not(.mj-ab)';
  var css = d.createElement('style'); css.id = 'vb-mejoras-css'; css.textContent =
    '.mj-e{width:20px;height:20px;display:block}' +
    /* la campana la redibuja el sistema cada vez que cambia el número: el ícono va por estilo */
    (IM['🔔'] ? 'body:not(.pub) header.top #uxBell>svg{display:none!important}body:not(.pub) header.top #uxBell::before{content:"";width:20px;height:20px;background:url("' + IM['🔔'] + '") center/contain no-repeat}' : '') +
    /* celular: el botón redondo de Dispensa se veía vacío (sin su ícono) */
    '@media(max-width:899px){.side-cta span[aria-hidden]{position:static!important;width:auto!important;height:auto!important;clip:auto!important;flex:none!important;font-size:24px!important}}' +
    'body:not(.pub) header.top .ux-k,body:not(.pub) header.top .ux-bell,body:not(.pub) header.top .ux-tema,body:not(.pub) header.top #btnHuella,body:not(.pub) header.top .vb-tb{box-sizing:border-box;height:40px!important;min-height:40px!important;border-radius:11px!important;flex:none}' +
    'body:not(.pub) header.top .ux-bell,body:not(.pub) header.top .ux-tema,body:not(.pub) header.top .vb-tb{width:40px!important;min-width:40px;padding:0!important;justify-content:center;align-items:center}' +
    'body:not(.pub) header.top .ux-bell{position:relative;overflow:visible}#asisBtn{cursor:pointer}#asisBtn[aria-expanded=true]{background:var(--s2);border-color:var(--ac)}' +
    'body:not(.pub) header.top #vbTop{min-width:0;flex:0 1 auto;overflow:hidden}body:not(.pub) header.top #vbTop b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '@media(max-width:899px){body:not(.pub) header.top{gap:7px}body:not(.pub) header.top #vbTop{flex:1 1 0}body:not(.pub) header.top #btnHuella{width:40px!important;min-width:40px;padding:0!important;justify-content:center;font-size:0}body:not(.pub) header.top #btnHuella *{font-size:17px}}' +
    '.mj-pin{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:9px;width:100%;min-height:38px;padding:0 10px;border:1px solid var(--bd);border-radius:11px;color:var(--mu);font-size:13px;font-weight:700;cursor:pointer}.mj-pin:hover{background:var(--s2);color:var(--tx)}.mj-pin:focus-visible{outline:3px solid var(--ac);outline-offset:2px}.mj-pin svg{width:18px;height:18px;flex:none}' +
    '@media(max-width:899px){.mj-pin{display:none}}' +
    '@media(min-width:900px){' +
    'body.mj-auto:not(.pub) .app{grid-template-columns:72px minmax(0,1fr)}' +
    'body.mj-auto:not(.pub) .side{width:72px;overflow-x:hidden;z-index:45;transition:width .16s ease,box-shadow .16s ease}' +
    'body.mj-auto:not(.pub) .side.mj-ab{width:260px;box-shadow:0 18px 50px rgba(0,0,0,.24)}' +
    N + '{padding-left:10px;padding-right:10px;gap:10px;scrollbar-width:none}' + N + ' #nav{scrollbar-width:none;overflow-x:hidden}' + N + '::-webkit-scrollbar,' + N + ' #nav::-webkit-scrollbar{display:none}' +
    /* logo: en la franja va el ícono de la organización, entero */
    N + ' .brand{padding:4px 0;display:flex;justify-content:center}' + N + ' .brand img{display:none!important}' + N + ' .brand::before{content:"";width:44px;height:44px;border-radius:12px;background:url("assets/icon-192.png") center/contain no-repeat}' +
    N + ' .side-cta{padding:0;justify-content:center;gap:0}' + N + ' .side-cta span:not([aria-hidden]),' + N + ' .side-cta kbd{display:none}' + N + ' .side-cta span[aria-hidden]{flex:none}' +
    N + ' #nav a{font-size:0!important;gap:0;justify-content:center;position:relative;padding-left:0;padding-right:0}' + N + ' #nav a>span:not(.nav-badge){position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    N + ' #nav a .nav-badge{position:absolute;right:5px;top:6px;width:9px;height:9px;min-width:0;padding:0;margin:0;font-size:0;border-radius:50%}' +
    N + ' #nav .nav-gh{font-size:0;padding:0;min-height:0;height:1px;width:26px;margin:9px auto;background:var(--bd);pointer-events:none}' + N + ' #nav .nav-gh>*{display:none!important}' +
    N + ' #nav .nav-g.cerr .nav-gh{height:42px;width:100%;margin:2px 0;background:none;pointer-events:auto;display:flex;align-items:center;justify-content:center}' + N + ' #nav .nav-g.cerr .nav-gh::before{content:attr(data-i);font-size:17px}' +
    N + ' .side-inst,' + N + ' #vbUser>*:not(.mj-pin):not(.bp-user),' + N + ' .bp-nm,' + N + ' .bp-out,' + N + ' .mj-pin span{display:none!important}' +
    N + ' .bp-user{justify-content:center;padding:6px 0;background:none}' + N + ' .mj-pin{justify-content:center;padding:0}' +
    'body.mj-auto:not(.pub) .side.mj-ab #nav a,body.mj-auto:not(.pub) .side.mj-ab .side-cta{white-space:nowrap}' +
    '}' +
    '@media(prefers-reduced-motion:reduce){body.mj-auto .side{transition:none!important}}' +
    '#asis{position:fixed;top:70px;right:18px;z-index:95;width:min(400px,calc(100vw - 20px));max-height:min(620px,calc(100vh - 90px));display:flex;flex-direction:column;background:var(--s1);color:var(--tx);border:1px solid var(--bd2,var(--bd));border-radius:18px;box-shadow:0 20px 50px rgba(0,0,0,.24);overflow:hidden}#asis[hidden]{display:none}' +
    '#asis .ah{display:flex;align-items:center;gap:9px;padding:12px 12px 12px 16px;border-bottom:1px solid var(--bd)}#asis .ah b{flex:1;font-size:15px}' +
    '#asis .ab{flex:1;min-height:0;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:9px}' +
    '#asis .am{max-width:90%;padding:10px 13px;border-radius:14px;font-size:14px;line-height:1.45;white-space:pre-line;overflow-wrap:anywhere;background:color-mix(in srgb,var(--tx) 8%,var(--s1));align-self:flex-start}#asis .am.yo{background:var(--ac);color:var(--ac-ink,#0B0E09);align-self:flex-end}html[data-tema="claro"] #asis .am.yo{color:#fff}' +
    '#asis .am a{display:inline-block;margin-top:6px;color:inherit;text-decoration:underline;font-weight:700}' +
    '#asis .as{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px}#asis .as button{all:unset;box-sizing:border-box;border:1px solid var(--bd);border-radius:99px;min-height:34px;padding:6px 12px;font-size:12.5px;font-weight:600;cursor:pointer}#asis .as button:hover{background:var(--s2)}#asis .as button:focus-visible{outline:3px solid var(--ac)}' +
    '#asis form{display:flex;gap:7px;padding:10px 12px 12px;border-top:1px solid var(--bd)}#asis form .in{flex:1;min-width:0;font-size:16px}#asis form .btn,#asis .ah .btn{flex:none;width:42px;min-width:42px;height:42px;min-height:42px;padding:0;justify-content:center;display:inline-flex;align-items:center}' +
    '#asis .oye{background:#d93636!important;color:#fff!important}#asis .ah [aria-pressed=true]{background:var(--s2);border-color:var(--ac)}' +
    '@media(max-width:899px){#asis{top:auto;bottom:calc(88px + env(safe-area-inset-bottom));right:10px;left:10px;width:auto;max-height:70vh}}' +
    '@media print{#asis{display:none!important}}body.pub #asis,body.pub #asisBtn{display:none!important}';
  d.head.appendChild(css);

  /* ---------- 1) barra superior ---------- */
  function cambia(b, e) { var s = b && b.querySelector('svg'); if (s) s.outerHTML = im(e); }
  function tema() { var b = d.getElementById('btnTema'); if (!b) return; var o = d.documentElement.getAttribute('data-tema') === 'oscuro', e = o ? '☀️' : '🌙'; if (b._mj === e && !b.querySelector('svg')) return; b._mj = e; b.innerHTML = im(e); }
  function barra() {
    var top = d.querySelector('header.top'), k = top && top.querySelector('.ux-k'), be = d.getElementById('uxBell'), w = d.getElementById('vbPub'), bt = d.getElementById('btnTema'); if (!top) return;
    cambia(k, '🔍'); if (k && !k.title) k.title = 'Buscar (Ctrl + K)';
    if (w && !w._mj) { w._mj = 1; w.innerHTML = im('🌐'); }
    if (be && !d.getElementById('asisBtn')) { var a = d.createElement('button'); a.type = 'button'; a.id = 'asisBtn'; a.className = 'vb-tb'; a.title = 'Asistente'; a.setAttribute('aria-label', 'Asistente'); a.setAttribute('aria-haspopup', 'dialog'); a.setAttribute('aria-expanded', 'false'); a.setAttribute('data-act', 'asis'); a.innerHTML = im('✨'); (d.getElementById('uxAvisos') || be).after(a); }
    var asb = d.getElementById('asisBtn'); if (asb && bt && w && !top._mjOrd && top._vbOrd) { top._mjOrd = 1; asb.after(bt); bt.after(w); }
    tema();
  }
  var _ta = CM.temaAplicar; if (_ta) CM.temaAplicar = function () { var r = _ta.apply(this, arguments); try { tema(); } catch (e) { /* nada */ } return r; };

  /* ---------- 2) menú lateral plegable ---------- */
  var side = d.querySelector('aside.side');
  function quien() { var me = CM.nube && CM.nube.ses && CM.nube.ses.me, u = !me && CM.usuarioActual ? CM.usuarioActual() : null; return String((me && (me.id || me.correo || me.nombre)) || (u && u.id) || ''); }
  function fijo() { return lee('vbong_menu:' + quien()) === 'fijo'; }
  var PI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var SI = { 'Pacientes': '👥', 'Donaciones y caja': '💵', 'Producción y stock': '📦', 'Equipo': '👔', 'Comunidad': '⭐', 'Reportes': '📈', 'Sistema': '⚙️' };
  function menu() {
    if (!side || pub()) return; var f = fijo(), pie = d.getElementById('vbUser'), p = side.querySelector('.mj-pin');
    d.body.classList.toggle('mj-auto', !f); if (f) side.classList.remove('mj-ab');
    if (pie && !pie.hidden) {
      if (!p) { p = d.createElement('button'); p.type = 'button'; p.className = 'mj-pin'; p.setAttribute('data-act', 'mj-pin'); pie.insertBefore(p, pie.firstChild); }
      var h = f ? PI + '<path d="M11 17l-5-5 5-5M18 17l-5-5 5-5"/></svg><span>Plegar solo</span>' : PI + '<path d="M12 17v5M9 3h6l-1 7 4 4H6l4-4z"/></svg><span>Dejar fijo</span>';
      if (p._h !== h) { p._h = h; p.innerHTML = h; p.title = f ? 'El menú se pliega solo' : 'Dejar el menú siempre abierto'; p.setAttribute('aria-label', p.title); p.setAttribute('aria-pressed', String(f)); }
    }
    side.querySelectorAll('#nav a').forEach(function (a) { var s = a.querySelector('span:not(.nav-badge)'); if (s) a.title = f ? '' : s.textContent.trim(); });
    side.querySelectorAll('#nav .nav-gh').forEach(function (b) { b.setAttribute('data-i', SI[b.getAttribute('data-g')] || '•'); });
    var c = d.getElementById('sideCta'); if (c) c.title = f ? '' : 'Dispensa (F1)';
  }
  CM.acts['mj-pin'] = function () { var f = !fijo(); guarda('vbong_menu:' + quien(), f ? 'fijo' : 'auto'); menu(); CM.toast(f ? 'Menú fijo.' : 'El menú ahora se pliega solo.'); };
  if (side) {
    var tA = 0, tC = 0, ab = function (v) { side.classList.toggle('mj-ab', !!v && !fijo()); };
    side.addEventListener('pointerenter', function (e) { if (e.pointerType === 'touch') return; clearTimeout(tC); tA = setTimeout(function () { ab(true); }, 120); });
    side.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; clearTimeout(tA); tC = setTimeout(function () { ab(false); }, 220); });
    side.addEventListener('focusin', function (e) { try { if (e.target.matches(':focus-visible')) ab(true); } catch (x) { /* nada */ } });
    side.addEventListener('focusout', function (e) { if (!side.contains(e.relatedTarget) && !side.matches(':hover')) ab(false); });
    /* pantalla táctil grande: el primer toque abre la franja y recién el segundo elige */
    side.addEventListener('click', function (e) { if (e.pointerType !== 'touch' || !PC() || fijo() || side.classList.contains('mj-ab')) return; e.preventDefault(); e.stopPropagation(); ab(true); }, true);
    d.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch' && !side.contains(e.target)) ab(false); }, true);
  }

  /* ---------- 3) asistente ---------- */
  /* lo mismo que ve el usuario en su menú: permisos del rol y módulos prendidos */
  function puede(k) { return CM.NAV.some(function (n) { return n[0] === k && CM.visible(n); }); }
  function Nz(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9%+ ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function cn(n) { return CM.fmtNum ? CM.fmtNum(n) : String(n); }
  function un(u) { return u === 'g' ? 'Gr.' : u === 'ml' ? 'Ml.' : 'Und.'; }
  function pl(n, a, b) { return cn(n) + ' ' + (n === 1 ? a : b); }
  function lista(l, f, m) { m = m || 6; return l.slice(0, m).map(function (x) { return '• ' + f(x); }).join('\n') + (l.length > m ? '\n… y ' + (l.length - m) + ' más' : ''); }
  function R(m, go, b) { return { m: m, go: go, b: b }; }
  var NOP = 'Tu usuario no tiene permiso para ver eso, o el módulo está apagado.';
  function rango(q) { var h = CM.hoy(); if (/\bayer\b/.test(q)) { var a = CM.addDays(h, -1); return [a, a, 'Ayer']; } if (/\bsemana\b/.test(q)) return [CM.addDays(h, -6), h, 'En los últimos 7 días']; if (/\bmes\b/.test(q)) return [h.slice(0, 8) + '01', h, 'En lo que va del mes']; return [h, h, 'Hoy']; }
  var VAC = {}; 'de la el los las un una y o a al del en con por para que cuanto cuanta cuantos cuantas hay queda quedan stock tengo tenemos precio aporte vale cuesta sale es esta dame decime ver lote busca buscar paciente reprocann socio cuota ficha legajo'.split(' ').forEach(function (x) { VAC[x] = 1; });
  function mejor(L, q, txt) {
    var w = q.split(' ').filter(function (p) { return p.length > 2 && !VAC[p]; }); if (!w.length) return [];
    var r = L.map(function (x) { var t = ' ' + Nz(txt(x)) + ' '; return [x, w.filter(function (p) { return t.indexOf(' ' + p.replace(/s$/, '')) >= 0; }).length]; }).filter(function (x) { return x[1]; });
    var mx = Math.max.apply(null, [0].concat(r.map(function (x) { return x[1]; }))); return r.filter(function (x) { return x[1] === mx; }).map(function (x) { return x[0]; });
  }
  function nom(p) { return String((p && p.nombre) || 'Paciente').replace(/\s*\((ficticio|ficticia|ejemplo)\)/i, ''); }
  function pacs() { return Object.keys(CM.db.pacientes || {}).map(function (k) { return CM.db.pacientes[k]; }).filter(function (p) { return p && !p.baja; }); }
  function repT(p) { var e = CM.estadoRep(p.reprocann); return ((CM.REP_LABEL && CM.REP_LABEL[e.k]) || e.k) + (e.vence ? ' (vence el ' + CM.fmtFecha(e.vence) + ')' : ''); }
  function lotes() { return CM.lotesVivos().map(function (l) { return { n: l.nombre, l: l.id, c: CM.stockLote(l.id), u: un(l.unidad), min: l.min || 0, ing: (CM.db.movs || []).some(function (m) { return m.lote === l.id && m.tipo === 'ingreso'; }) }; }); }
  function prods() { return CM.VTA ? CM.VTA.prods().filter(function (x) { return x.activo !== false; }).map(function (x) { return { n: x.n, c: CM.VTA.stock(x.id), u: un(x.unidad), min: x.min || 0, p: x.precio }; }) : []; }
  function responde(t) {
    var q = Nz(t), db = CM.db, h = CM.hoy(), l; if (!q) return R('Decime qué necesitás.');
    if (/\b(dosis|dosificar|gotas|recet\w*|diagnostic\w*|sintoma\w*|contraindic\w*|interaccion\w*|efectos?|embaraz\w*|tomar|recomend\w+ (para|si)|sirve para|cura)\b/.test(q) || /\bque (cepa|aceite|flor|genetica)\b.*\b(para|dolor|dormir)\b/.test(q)) return R('Eso lo tiene que responder el equipo médico. No doy indicaciones de tratamiento ni de dosis.');
    if (/historia clinica|patologia|enfermedad/.test(q) && !/^(abri|abrir|abrime|ir a|anda a|llevame a)\b/.test(q)) return R('Los datos de salud no se muestran acá. Se ven en la ficha del paciente, con el permiso que corresponde.', puede('pacientes') && 'pacientes', 'Ir a Pacientes');
    if (/\b(ayuda|que podes|que sabes|que puedo)\b/.test(q)) return R('Podés preguntarme, por ejemplo:\n• ¿Cuánto se dispensó hoy?\n• ¿Cómo está la caja?\n• ¿Cuánto queda de un lote o producto?\n• ¿Quién tiene el REPROCANN vencido?\n• ¿Quién está trabajando?\n• Abrir pacientes');
    var ir = /^(abri|abrir|abrime|ir a|anda a|llevame a|mostrame|entrar a)\s*(la|el|los|las|a)?\s*(.*)$/.exec(q);
    if (ir && ir[3]) {
      var k = ir[3], P = CM.NAV.filter(function (n) { return n[0] !== '-'; }).concat([['cierre', 'Arqueo y cierre', '', 'cierre'], ['cajas-cerradas', 'Cajas cerradas', '', 'cerradas']]);
      var s = P.filter(function (n) { return Nz(n[1]) === k; })[0] || P.filter(function (n) { return Nz(n[1]).indexOf(k) >= 0 || n[0] === k; })[0] || P.filter(function (n) { return Nz(n[1]).split(' ').some(function (w) { return w.length > 3 && k.indexOf(w) >= 0; }); })[0];
      if (s) { if (!CM.visible(s)) return R(NOP); g.location.hash = '#/' + s[0]; return R('Listo, abrí ' + s[1] + '.'); }
    }
    if (/reprocann|vencid|por vencer/.test(q)) {
      if (!puede('reprocann')) return R(NOP);
      var uno = /\bde\b/.test(q) ? mejor(pacs(), q.replace(/vencid\w*|por vencer|vence|quien\w*|tiene\w*/g, ''), function (p) { return p.nombre; }) : [];
      if (uno.length === 1) return R('REPROCANN de ' + nom(uno[0]) + ': ' + repT(uno[0]) + '.', 'reprocann', 'Ver REPROCANN');
      var E = pacs().map(function (p) { return { p: p, e: CM.estadoRep(p.reprocann) }; }), v = E.filter(function (x) { return x.e.k === 'vencido'; }), w = E.filter(function (x) { return x.e.k === 'valido' && x.e.prox; }), f = function (x) { return nom(x.p) + (x.e.vence ? ' · ' + CM.fmtFecha(x.e.vence) : ''); };
      return R(!v.length && !w.length ? 'No hay REPROCANN vencidos ni por vencer.' : [v.length ? 'Vencidos (' + v.length + '):\n' + lista(v, f) : '', w.length ? 'Por vencer (' + w.length + '):\n' + lista(w, f) : ''].filter(Boolean).join('\n'), 'reprocann', 'Ver REPROCANN');
    }
    if (/\bcajas?\b|arqueo|efectivo/.test(q)) {
      if (!puede('caja') || !CM.can('caja', 'ver')) return R(NOP);
      var A = CM.cajasAbiertas ? CM.cajasAbiertas() : (CM.cajaAbierta() ? [CM.cajaAbierta()] : []); if (!A.length) return R('No hay ninguna caja abierta.', 'caja', 'Ir a la caja');
      return R(A.slice(0, 4).map(function (c) { var o = CM.totCaja(c); return (CM.cajaNombre ? CM.cajaNombre(c) : 'Caja') + ' · abierta\nIngresos: ' + CM.fmtMoney(o.ingresos) + '\nEgresos: ' + CM.fmtMoney(o.egresos) + '\nEfectivo que debería haber: ' + CM.fmtMoney(o.esperadoEf); }).join('\n\n'), 'caja', 'Ir a la caja');
    }
    if (/quien.*(trabaj|esta|vino|ficho)|presente|fich(o|aron|aje)\b|equipo hoy/.test(q)) {
      if (!puede('personal')) return R(NOP);
      var u = {}; (db.fichas || []).filter(function (x) { return x.fecha === h; }).sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); }).forEach(function (x) { u[x.emp] = x; });
      l = (db.staff || []).filter(function (e) { return u[e.id] && u[e.id].tipo === 'entrada'; });
      return R(l.length ? 'Están trabajando ' + l.length + ':\n' + lista(l, function (e) { return nom(e) + ' · desde las ' + CM.fmtHora(u[e.id].ts); }) : 'Hoy todavía no hay nadie con la entrada fichada.', 'personal', 'Ver Personal y fichaje');
    }
    if (/solicitud|turno/.test(q)) {
      if (!puede('solicitudes')) return R(NOP); var m = db.menu || {};
      l = (m.hcs || []).filter(function (x) { return x.estado === 'pendiente'; }).length; var tn = (m.turnos || []).filter(function (x) { return x.estado === 'solicitado'; }).length;
      return R(l + tn ? 'Para atender:\n' + [l ? '• ' + pl(l, 'formulario', 'formularios') : '', tn ? '• ' + pl(tn, 'pedido de turno', 'pedidos de turno') : ''].filter(Boolean).join('\n') : 'No hay solicitudes pendientes.', 'solicitudes', 'Ver solicitudes');
    }
    if (/cuota|membresia|atrasad/.test(q)) {
      if (!puede('fidelizacion')) return R(NOP); l = (db.membresias || []).filter(function (x) { return CM.estadoMemb(x) === 'vencida'; });
      return R(l.length ? 'Membresías vencidas (' + l.length + '):\n' + lista(l, function (x) { return nom(CM.paciente(x.dni)) + ' · pagada hasta el ' + CM.fmtFecha(x.pagadoHasta); }) : 'No hay membresías vencidas.', 'fidelizacion', 'Ver Fidelización');
    }
    var r = rango(q), en = function (x) { return x.fecha >= r[0] && x.fecha <= r[1]; };
    if (/dispens|entreg/.test(q)) {
      if (!puede('dispensaciones')) return R(NOP); l = (db.disp || []).filter(function (x) { return en(x) && !x.anulada; });
      if (/mas (se )?(dispens|entreg)/.test(q)) { var c = {}; (db.disp || []).filter(function (x) { return !x.anulada && x.fecha >= CM.addDays(h, -30); }).forEach(function (x) { c[x.nombre] = (c[x.nombre] || 0) + 1; }); var o = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }); return R(o.length ? 'Lo más dispensado en 30 días:\n' + lista(o, function (n) { return n + ' · ' + pl(c[n], 'vez', 'veces'); }, 5) : 'No hay dispensas en los últimos 30 días.', 'dispensaciones', 'Ver historial'); }
      var ug = {}; l.forEach(function (x) { ug[un(x.unidad)] = (ug[un(x.unidad)] || 0) + (+x.cant || 0); }); var gr = {}; l.forEach(function (x) { gr[x.grupo || x.id] = 1; });
      return R(l.length ? r[2] + ': ' + pl(Object.keys(gr).length, 'dispensa', 'dispensas') + ' (' + Object.keys(ug).map(function (k) { return cn(Math.round(ug[k] * 100) / 100) + ' ' + k; }).join(' + ') + ').' : r[2] + ' no hay dispensas registradas.', 'dispensaciones', 'Ver historial');
    }
    if (/donacion|aporte|recaud|cuanto (se )?(hizo|hicimos)/.test(q)) {
      if (!puede('aportes')) return R(NOP); l = (db.aportes || []).filter(function (a) { return en(a) && a.estado !== 'anulado' && !a.anulado && a.estado !== 'quitada'; });
      return R(l.length ? r[2] + ': ' + pl(l.length, 'donación', 'donaciones') + ' por ' + CM.fmtMoney(l.reduce(function (s, a) { return s + (a.cent || 0); }, 0)) + '.' : r[2] + ' no hay donaciones registradas.', 'aportes', 'Ver donaciones');
    }
    if (/\bvent|vend/.test(q) && CM.ventas) {
      if (!CM.can('caja', 'ver') || !puede('caja')) return R(NOP); l = CM.ventas(function (v) { return en(v) && !v.anulada; });
      return R(l.length ? r[2] + ': ' + pl(l.length, 'venta', 'ventas') + ' de otros rubros por ' + CM.fmtMoney(l.reduce(function (s, v) { return s + (v.total || 0); }, 0)) + '.' : r[2] + ' no hay ventas de otros rubros.', 'caja', 'Ir a la caja');
    }
    if (/pendiente|que falta|avisos|importante|novedad|resumen/.test(q)) { l = CM.uxAvisos ? CM.uxAvisos() : []; return R(l.length ? 'Para mirar:\n' + lista(l, function (x) { return x.n + ' · ' + x.t; }) : 'Está todo al día.'); }
    var vS = puede('trazabilidad') || puede('dispensa');
    if (/(stock|falta|reponer|queda).*(bajo|poco|falta|reponer|menos)|que reponer/.test(q)) {
      if (!vS) return R(NOP); l = lotes().filter(function (x) { return x.ing && x.c <= x.min; }).concat(prods().filter(function (x) { return x.c <= x.min; }));
      return R(l.length ? 'Con poco stock:\n' + lista(l, function (x) { return x.n + ' · quedan ' + cn(x.c) + ' ' + x.u; }) : 'No hay productos con stock bajo.', puede('trazabilidad') && 'trazabilidad', 'Ver stock');
    }
    if (vS) { l = mejor(lotes().filter(function (x) { return x.ing; }).concat(prods()), q, function (x) { return x.n + ' ' + (x.l || ''); }); if (l.length) return R(lista(l, function (x) { return x.n + (x.l ? ' (' + x.l + ')' : '') + ': quedan ' + cn(x.c) + ' ' + x.u + (x.p ? ' · precio ' + CM.fmtMoney(x.p) : ''); }, 6), puede('trazabilidad') && 'trazabilidad', 'Ver stock'); }
    if (puede('pacientes')) {
      l = mejor(pacs(), q, function (p) { return p.nombre + ' ' + p.dni + ' ' + (p.leg || ''); });
      if (l.length === 1) { var p = l[0]; return { m: nom(p) + ' · legajo ' + CM.legDe(p.dni) + '\nREPROCANN: ' + repT(p) + (puede('dispensaciones') ? '\nRetiró este mes: ' + cn(CM.gramosMes(p.dni, CM.mesActual())) + ' Gr.' : ''), pac: p.dni, b: 'Abrir ficha' }; }
      if (l.length) return R('Encontré varios:\n' + lista(l, function (p) { return nom(p) + ' · legajo ' + CM.legDe(p.dni); }), 'pacientes', 'Ver pacientes');
    }
    return R('No encontré eso. Probá con «¿cuánto se dispensó hoy?», «¿cómo está la caja?» o el nombre de un producto o paciente.');
  }
  CM.asisResponde = responde;
  var box = null, voz = false, rec = null, de = null;
  function habla(t) { try { g.speechSynthesis.cancel(); if (!voz || !t) return; var u = new g.SpeechSynthesisUtterance(t.replace(/\$ ?([\d.]+)(,00)?/g, function (m, n) { return n.replace(/\./g, '') + ' pesos'; }).replace(/\bGr\./g, 'gramos').replace(/\bUnd\./g, 'unidades').replace(/•|·/g, ',')); u.lang = 'es-AR'; g.speechSynthesis.speak(u); } catch (e) { /* sin voz */ } }
  function burb(t, yo, r) {
    var x = d.createElement('div'); x.className = 'am' + (yo ? ' yo' : ''); x.textContent = t;
    if (r && r.b && (r.go || r.pac)) { x.appendChild(d.createElement('br')); var a = d.createElement('a'); a.href = r.pac ? '#/paciente/' + encodeURIComponent(r.pac) : '#/' + r.go; a.textContent = r.b + ' →'; a.onclick = function () { if (r.pac || !PC()) abre(false); }; x.appendChild(a); }
    var b = box.querySelector('.ab'); b.appendChild(x); b.scrollTop = 1e6;
  }
  function pregunta(t) { t = String(t || '').trim().slice(0, 200); if (!t) return; burb(t, 1); var r; try { r = responde(t); } catch (e) { r = { m: 'No pude resolver esa consulta. Probá con otras palabras.' }; } burb(r.m, 0, r); habla(r.m); }
  function sug() { return [puede('dispensaciones') && '¿Cuánto se dispensó hoy?', puede('caja') && '¿Cómo está la caja?', puede('trazabilidad') && '¿Qué tiene stock bajo?', puede('reprocann') && 'REPROCANN vencidos', '¿Qué hay pendiente?'].filter(Boolean).slice(0, 4); }
  function crea() {
    box = d.createElement('section'); box.id = 'asis'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Asistente');
    box.innerHTML = '<div class="ah">' + im('✨') + '<b>Asistente</b><button type="button" class="btn sm" id="asV" title="Leer las respuestas en voz alta" aria-label="Leer las respuestas en voz alta" aria-pressed="false">🔈</button><button type="button" class="btn sm" id="asX" title="Cerrar" aria-label="Cerrar">✕</button></div><div class="ab" aria-live="polite"></div><div class="as"></div><form><input class="in" id="asQ" autocomplete="off" maxlength="200" placeholder="Preguntame algo" aria-label="Tu pregunta"><button type="button" class="btn" id="asM" title="Hablar" aria-label="Hablar">🎤</button><button class="btn pri" title="Enviar" aria-label="Enviar">➤</button></form>';
    d.body.appendChild(box);
    box.querySelector('#asX').onclick = function () { abre(false); };
    box.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); var i = box.querySelector('#asQ'); pregunta(i.value); i.value = ''; });
    box.querySelector('#asV').onclick = function (e) { voz = !voz; e.currentTarget.setAttribute('aria-pressed', String(voz)); e.currentTarget.textContent = voz ? '🔊' : '🔈'; if (!voz) habla(''); };
    var SR = g.SpeechRecognition || g.webkitSpeechRecognition, m = box.querySelector('#asM');
    if (!SR) m.style.display = 'none'; else m.onclick = function () {
      if (rec) { rec.stop(); return; } rec = new SR(); rec.lang = 'es-AR'; rec.interimResults = false; m.classList.add('oye');
      rec.onresult = function (e) { pregunta(e.results[0][0].transcript); }; rec.onerror = function (e) { if (e.error === 'not-allowed') CM.toast('Permití el micrófono para hablar con el asistente.', true); };
      rec.onend = function () { rec = null; m.classList.remove('oye'); }; try { rec.start(); } catch (e) { rec = null; m.classList.remove('oye'); }
    };
  }
  function abre(v) {
    if (v && (pub() || (CM.sesionOk && !CM.sesionOk()))) return; if (!box) { if (!v) return; crea(); }
    if (v) { var q = quien(); if (de !== q) { de = q; box.querySelector('.ab').innerHTML = ''; burb('Hola. ¿Qué necesitás?'); }
      box.querySelector('.as').innerHTML = sug().map(function (x) { return '<button type="button">' + esc(x) + '</button>'; }).join(''); box.querySelectorAll('.as button').forEach(function (b) { b.onclick = function () { pregunta(b.textContent); }; });
      var pop = d.getElementById('uxAvisos'); if (pop && !pop.hidden && d.getElementById('uxBell')) d.getElementById('uxBell').click(); }
    box.hidden = !v; var bt = d.getElementById('asisBtn'); if (bt) bt.setAttribute('aria-expanded', String(!!v));
    if (v) { if (PC()) box.querySelector('#asQ').focus(); } else { habla(''); if (rec) rec.stop(); }
  }
  CM.acts.asis = function () { abre(!box || box.hidden); };
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box && !box.hidden && !(CM.modal && CM.modal.isOpen())) abre(false); });

  /* ---------- enganche ---------- */
  function todo() { try { if (pub()) { if (box && !box.hidden) abre(false); de = null; return; } barra(); menu(); } catch (e) { /* la capa nunca frena al sistema */ } }
  CM.afterRender = (function (prev) { return function (r) { if (prev) prev(r); todo(); }; })(CM.afterRender);
  g.setInterval(todo, 3000);
  todo();
})(window);
