const Motor=(function nucleo() {
    const PI = Math.PI, TAB = 720 * 4;
    class Linha {   // atraso com leitura entre amostras
      constructor(n) { let k = 64; while (k < n + 8) k *= 2; this.b = new Float32Array(k); this.m = k - 1; this.w = 0; }
      put(x) { this.b[this.w = (this.w + 1) & this.m] = x; }
      get(d) { const i = d | 0, f = d - i, a = this.b[(this.w - i) & this.m], c = this.b[(this.w - i - 1) & this.m]; return a + (c - a) * f; }
    }
    class Res { constructor(sr, f, q, g) { const w = 2 * PI * f / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al; this.b0 = al / a0 * g; this.a1 = -2 * Math.cos(w) / a0; this.a2 = (1 - al) / a0; this.x1 = this.x2 = this.y1 = this.y2 = 0; }
      t(x) { const y = this.b0 * (x - this.x2) - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; } }
    class Motor {
      constructor(sr, c) { this.sr = sr; this.sd = 12345; this.monta(c); }
      rnd() { this.sd = (this.sd * 16807) % 2147483647; return this.sd / 2147483647; }
      monta(c) {
        const sr = this.sr, n = c.f.length, u = (f) => 1 - Math.exp(-2 * PI * f / sr); this.c = c; this.n = n; this.ph = this.ph || 0; this.rpm = this.rpm || 900; this.thr = this.thr || 0; this.bst = 0; this.q = 1;
        this.dual = !!c.b; const ns = this.dual ? 2 : 1, V = Math.sin; this.ns = ns;
        // tabelas por ângulo: abertura das válvulas, volume e variação de volume
        const lev = new Float32Array(TAB), lin = new Float32Array(TAB), vol = new Float32Array(TAB), dv = new Float32Array(TAB), lob = (a, o, d, e) => { const x = (((a - o) % 720) + 720) % 720; return x < d ? Math.pow(V(PI * x / d), e) : 0; }, ex = c.cam || 0;
        const vv = (a) => { const r = a * PI / 180, k = 0.29; return (1 - Math.cos(r)) / 2 + (1 - Math.sqrt(1 - k * k * V(r) * V(r))) / (2 * k); };
        for (let i = 0; i < TAB; i++) { const a = i / 4; lev[i] = lob(a, c.ev[0] - ex * 0.45, c.ev[1] + ex, c.rot ? 0.55 : 1.15); lin[i] = lob(a, c.iv[0] - ex * 0.45, c.iv[1] + ex, 1.2); vol[i] = 0.105 + 0.895 * vv(a); dv[i] = (vv(a + 0.5) - vv(a - 0.5)); }
        this.lev = lev; this.lin = lin; this.vol = vol; this.dv = dv; this.evo = ((c.ev[0] - ex * 0.45) % 720 + 720) % 720; this.ivc = (c.iv[0] - ex * 0.45 + c.iv[1] + ex) % 720;
        // canos
        const ce = 545, cx = 470, cf = 400; this.lp = c.l.map((x) => Math.max(3, x / ce * sr)); this.cc = Math.max(4, (c.lc || 0.35) / cx * sr); this.F = this.lp.map((d) => new Linha(d * 1.3 + 8)); this.B = this.lp.map((d) => new Linha(d * 1.3 + 8)); this.fl = new Float32Array(n); this.bl = new Float32Array(n);
        this.pc = new Float32Array(n); this.am = new Float32Array(n).fill(1); this.ul = new Float32Array(n).fill(9); this.gas = new Float32Array(n); this.nz = new Float32Array(n); this.jit = new Float32Array(n);
        // grupos do coletor de ferro (3 em 1 nos seis em linha): cada grupo tem o cano dele até o encontro final
        this.grp = c.g || null; this.S = [];
        for (let s = 0; s < ns; s++) { const Ls = c.sx || [1.5, 0.5, 0.55]; this.S.push({ G: c.g ? [0, 1].map(() => ({ F: new Linha(sr * 0.004 + 8), B: new Linha(sr * 0.004 + 8), lf: 0, lb: 0 })) : null, dF: new Linha(sr * 0.012 + Ls[0] / cx * sr), dB: new Linha(sr * 0.012 + Ls[0] / cx * sr), mF: new Linha(sr * 0.004 + 200), mB: new Linha(sr * 0.004 + 200), tF: new Linha(sr * 0.02), tB: new Linha(sr * 0.02), nd: Math.max(4, Ls[0] * (1 + s * (c.b ? 0.045 : 0)) / cx * sr), nm: Math.max(4, Ls[1] / cf * sr), nt: Math.max(4, Ls[2] * (1 + s * 0.06) / cf * sr), l1: 0, l2: 0, l3: 0, l4: 0, l5: 0, l6: 0, l7: 0, l8: 0, l9: 0, u0: 0, hp: 0, h2: 0, tu: 0, tw: 0, pop: 0, pt: 0, xo: 0, nj: 0 }); }
        this.gd = Math.max(3, 0.30 / 520 * sr); this.kl = u(c.turbo ? 5000 : 8000); this.kc = u(c.kc || 7000); this.ns1 = c.ns1 || 0.30; this.ns2 = c.ns2 || 0.22; this.ktu = u(c.tuF || 1500); this.km = u(c.mf || 1500); this.kt = u(5200); this.kr = u(3400); this.kh = 1 - u(c.hpf || 55); this.kh2 = 1 - u(1000); this.kn = u(4200); this.kni = u(1700);
        this.mr = c.mr == null ? 0.86 : c.mr;   // relação de áreas do abafador: 0 = cano reto
        this.Ye = 1; this.Yc = c.yc || Math.min(n / ns, 4) * 0.62;
        // admissão e bloco
        const Li = c.li || 0.38; this.i1 = new Res(sr, 345 / (4 * Li), 2.2, 1.4); this.i2 = new Res(sr, c.fa || 105, 1.6, 1.2); this.i3 = new Res(sr, 345 / (4 * Li) * 3.1, 3, 0.7); this.i4 = new Res(sr, 2300, 1.2, 0.35); this.li1 = 0; this.li2 = 0;
        const ms = c.mass || 1; this.b1 = new Res(sr, 420 / Math.pow(ms, 0.4), 2.2, 1); this.b2 = new Res(sr, 980 / Math.pow(ms, 0.3), 3, 0.8); this.v1 = new Res(sr, 2350, 7, 1); this.v2 = new Res(sr, 3900, 8, 0.8); this.v3 = new Res(sr, 6100, 6, 0.5); this.tk = 0; this.fan = 0; this.fan2 = 0; this.gch = 0;
        this.g = (c.gn || 1) * 6; this.fd = 0;
      }
      // P: rpm, thr (0 a 1), bst (bar), cut (0/1 corte), pop (0 a 1: quanto estoura ao tirar o pé), als
      roda(O, N, P) {
        const { c, n, sr, lev, lin, vol, dv, lp, F, B, fl, bl, pc, am, ul, gas, nz, S, ns, grp, jit } = this, dual = this.dual, nJ = n / ns, rot = c.rot, TB = TAB; const [oA, oB, oI, oM] = O; const dR = Math.exp(-1 / (sr * 0.7)), kr = 1 - Math.exp(-1 / (sr * 0.018)), kt = 1 - Math.exp(-1 / (sr * 0.02));
        const Ab = 0.90, r0 = c.r == null ? 0.05 : c.r, Yc = this.Yc, sY = 1 / (nJ * this.Ye + Yc), g3 = grp ? 1 / (n / 2 + 1.7) : 0;
        for (let s = 0; s < N; s++) {
          const th0 = this.thr; this.rpm += (P.rpm - this.rpm) * kr; this.thr += (P.thr - this.thr) * kt; this.bst += (P.bst - this.bst) * kt; if (th0 > 0.5) this.rico = 1; else this.rico = (this.rico || 0) * dR; const rpm = Math.max(60, this.rpm), th = this.thr, da = rpm * 6 / sr; this.ph += da; if (this.ph >= 720) this.ph -= 720; const ph = this.ph;
          const map = 0.20 + 0.80 * Math.pow(th, 0.65) * (1 - 0.12 * Math.max(0, rpm - 6500) / 3000) + this.bst * 0.85 * th, lento = Math.max(0, Math.min(1, (2300 - rpm) / 1300)), vt = c.vtec && rpm > c.vtec && th > 0.3 ? 1 : 0, kq = 1.45 * (vt ? 1.35 : 1) * 48000 / sr * 0.17;
          // temperatura do gás: acelerado o som anda mais rápido no cano
          const Ro = Ab - 0.26 * th * Math.min(1.2, rpm / 6000); this.q += ((1 + 0.10 * th + 0.03 * this.bst) - this.q) * 0.00004; const iq = 1 / this.q;
          let ti = 0, qi = 0, blk = 0; for (let k = 0; k < ns; k++) { S[k].j = 0; S[k].g0 = 0; S[k].g1 = 0; S[k].tb = 0; }
          for (let i = 0; i < n; i++) {
            let a = ph - c.f[i] - jit[i]; if (a < 0) a += 720; const ix = (a * 4) | 0; if (ix >= TB) continue; const ua = ul[i]; ul[i] = a;
            if (a < ua && ua < 1e3) {   // nova queima deste cilindro: força varia de ciclo a ciclo; em marcha lenta com comando bravo, falha
              const cv = 0.035 + 0.11 * lento + (c.lope || 0) * lento * 0.42 + (th < 0.06 && rpm > 1800 ? 0.30 : 0); let f = 1 + (this.rnd() + this.rnd() - 1) * cv * 2; if (c.lope && lento > 0.1 && this.rnd() < c.lope * lento * 0.16) f *= 0.2;
              if (P.cut) { this.gl = (this.gl || 0) + 720 / n / (rpm * 6) * 11.5; if (this.gl > 1) this.gl -= 1; const ct = P.lim ? (this.gl < 0.5 ? 0.96 : 0.08) : P.cut; if (this.rnd() < ct) { f = 0; if (this.rnd() < 0.05 + 0.13 * (P.pop || 0)) gas[i] = 0.24 + 0.30 * (P.pop || 0); } } else if (th < 0.05 && rpm > 1700) { f *= 0.35; if (this.rnd() < (P.pop || 0) * 0.05 * (this.rico || 0)) gas[i] = 0.21 + this.rnd() * 0.14 - 0.0; }
              am[i] = Math.max(0, f); jit[i] = (this.rnd() - 0.5) * (1.2 + 3.5 * lento); blk += am[i] * map; if (gas[i] > 0 && f > 0 && !P.cut) gas[i] *= 0.999;
            }
            const E = lev[ix], sk = dual ? S[c.b[i]] : S[0];
            if ((ua < this.evo && a >= this.evo)) { pc[i] = (0.10 + 3.6 * map * am[i]) * (rot ? 1.5 : 1) - 0.22 * (1 - map); if (gas[i] > 0.2 && this.rnd() < 0.55) { sk.pop = gas[i] * (P.cut ? 0.8 + this.rnd() * 0.7 : 0.3 + this.rnd() * 0.6); sk.pt = 0; gas[i] = 0; } }
            const back = B[i].get(lp[i] * iq); bl[i] += (back - bl[i]) * this.kl; const pm = bl[i] * 0.93; let out;
            if (E > 0.0008) {
              const A = E * (vt ? 1.15 : 1), pw = pm * 2, dp = pc[i] - pw, k1 = kq / (0.25 + vol[ix]), gv = A / (Math.sqrt(Math.abs(dp) + 0.02) + 0.1414), q = gv * dp / (1 + gv * (0.80 + k1)), np = pc[i] - q * k1 - (pc[i] + 1) * 1.32 * dv[ix] * da / vol[ix] * (rot ? 0.6 : 1); pc[i] = np > 9 ? 9 : np < -0.8 ? -0.8 : np;
              nz[i] += ((this.rnd() - 0.5) * q * Math.abs(q) - nz[i]) * this.kn; out = pm * (1 - 0.45 * A) + q * 0.80 + nz[i] * 1.1;
            } else { nz[i] *= 0.99; out = pm * 0.97 + nz[i] * 0.4; }
            F[i].put(out);
            // onda forte anda mais depressa e empina a frente (o rasgado do escape acelerado)
            const d = lp[i] * iq, y = F[i].get(Math.max(1, d * (1 - Math.max(-0.22, Math.min(0.36, fl[i] * this.ns1))))); fl[i] += (y - fl[i]) * this.kl;
            const kb = dual ? c.b[i] : 0; if (grp) { if (grp[i]) S[kb].g1 += fl[i]; else S[kb].g0 += fl[i]; } else S[kb].j += fl[i];
            const I = lin[ix]; if (I > 0) { const v = dv[ix] * da; qi += I * v * map * (0.85 + 0.15 * am[i]); if (a - ua > 0 && ua < this.ivc && a >= this.ivc) ti += 0.6; } if (E > 0 && ua < this.evo && a >= this.evo) ti += 0.7 + this.rnd() * 0.6;
          }
          // coletor
          let rA = 0, rB = 0;
          for (let k = 0; k < ns; k++) { const T1 = S[k]; let bc = T1.dB.get(T1.nd * iq); T1.l1 += (bc - T1.l1) * this.kc; bc = T1.l1 * 0.92; let fw;
            if (c.turbo) { T1.tb = bc; bc = T1.l9; }   // o que volta para o coletor é o que bateu na turbina
            if (grp) { const G = T1.G, b0 = G[0].B.get(this.gd * iq), b1 = G[1].B.get(this.gd * iq), p0 = 2 * (T1.g0 + 1.7 * b0) * g3, p1 = 2 * (T1.g1 + 1.7 * b1) * g3; G[0].pj = p0; G[1].pj = p1; G[0].F.put(p0 - b0); G[1].F.put(p1 - b1); const f0 = G[0].F.get(this.gd * iq), f1 = G[1].F.get(this.gd * 1.06 * iq), pj = 2 * (1.7 * f0 + 1.7 * f1 + 2.2 * bc) / 5.6; G[0].lb += (pj - f0 - G[0].lb) * this.kc; G[1].lb += (pj - f1 - G[1].lb) * this.kc; G[0].B.put(G[0].lb); G[1].B.put(G[1].lb); fw = pj - bc; T1.pj = pj; }
            else { const pj = 2 * (T1.j + Yc * bc) * sY; T1.pj = pj; fw = pj - bc; }
            if (c.turbo) { T1.l9 += (fw * 0.55 - T1.l9) * 0.5; T1.tu += (fw - T1.tu) * this.ktu; T1.tw += (T1.tu - T1.tw) * this.ktu; const wg = c.wg ? fw * 0.10 * Math.min(1, Math.max(0, this.bst - 0.3)) : 0; fw = T1.tw * 0.62 + T1.tb * 0.35; T1.wg = wg; } else T1.wg = 0;
            if (T1.pop > 0) { T1.pt += 1 / sr; const e = Math.exp(-T1.pt / 0.0045), x = T1.pop * (1 - Math.exp(-T1.pt / 0.00022)) * e; fw += x * (2.6 + (this.rnd() - 0.5) * 3.2) - T1.pop * 0.8 * Math.exp(-T1.pt / 0.014) * (1 - e); if (T1.pt > 0.07) T1.pop = 0; }
            T1.fw = fw; }
          if (dual) { const h = c.h || 0, a0 = S[0].fw, a1 = S[1].fw; S[0].fw = a0 * (1 - h) + a1 * h; S[1].fw = a1 * (1 - h) + a0 * h; }   // ligação em H ou X entre os dois lados
          for (let k = 0; k < ns; k++) { const T1 = S[k], m = this.mr; T1.dF.put(T1.fw); let x = T1.dF.get(Math.max(1, T1.nd * iq * (1 - Math.max(-0.14, Math.min(0.24, T1.l2 * this.ns2))))); T1.l2 += (x - T1.l2) * this.kc; x = T1.l2 * 0.93;
            // abafador: câmara larga com lã; o som bate nas duas pontas e só uma parte passa
            const b1 = T1.mB.get(T1.nm), p1 = x * (1 - m) + b1 * (1 + m) * 0.5; T1.dB.put(-m * x + b1 * (1 - m)); T1.mF.put(p1 * (1 + m * 0.4)); const f2 = T1.mF.get(T1.nm); T1.l3 += (f2 - T1.l3) * (m > 0.05 ? this.km : 0.9); const y = T1.l3, bt = T1.tB.get(T1.nt); T1.mB.put(m * y * 0.8 + bt * (1 - m)); T1.tF.put(y * (1 - m * 0.35) - bt * m * 0.7);
            // ponta aberta: quase tudo volta invertido, o resto vira som no ar (mais agudo sai mais)
            const e = T1.tF.get(T1.nt); T1.l5 += (e - T1.l5) * this.kr; T1.tB.put(-Ro * T1.l5 * 0.96); const u = e + Ro * T1.l5 + T1.wg; T1.nj += ((this.rnd() - 0.5) * u * Math.abs(u) - T1.nj) * this.kn; T1.hp = this.kh * (T1.hp + u - T1.u0); T1.h2 = this.kh2 * (T1.h2 + u - T1.u0); T1.u0 = u; const o = T1.hp * 0.5 + T1.h2 * 1.5 + T1.nj * 1.1; if (k) rB = o; else rA = o; }
          for (let i = 0; i < n; i++) { const kb = dual ? c.b[i] : 0, pj = grp ? S[kb].G[grp[i]].pj : S[kb].pj; B[i].put((pj - fl[i]) * (1 - r0)); }
          // admissão: sucção de cada cilindro no duto + chiado do ar
          const fq = qi * 22 * (0.25 + 0.75 * th); this.li1 += ((this.rnd() - 0.5) * Math.abs(fq) - this.li1) * this.kni; const xi = fq + this.li1 * 1.8, ai = this.i1.t(xi) + this.i2.t(xi) + this.i3.t(xi) + this.i4.t(xi);
          // bloco: batida da queima, válvulas, corrente e ventoinha do motor a ar
          if (ti > 0) this.tk = 1; this.tk *= 0.86; const nt = (this.rnd() - 0.5) * this.tk * ti0(ti, this), bm = this.b1.t(blk * 9) + this.b2.t(blk * 6 + nt * 0.6), vm = (this.v1.t(nt) + this.v2.t(nt) + this.v3.t(nt)) * (c.tick || 1); let fa = 0; if (c.fan) { this.fan += rpm / 60 * 1.75 * 28 / sr; if (this.fan > 1) this.fan -= 1; this.fan2 += ((this.rnd() - 0.5) - this.fan2) * 0.16; fa = (Math.sin(2 * PI * this.fan) * 0.05 + this.fan2 * 0.9) * Math.min(1.6, rpm / 3200) * 0.5; }
          this.gch += rpm / 60 * 21 / sr; if (this.gch > 1) this.gch -= 1; const ch = Math.sin(2 * PI * this.gch) * 0.012 * Math.min(1, rpm / 5000) * (c.tick || 1);
          if (this.fd < 1) this.fd = Math.min(1, this.fd + 1 / (sr * 0.04)); const gd = this.fd; oA[s] = rA * this.g * gd; oB[s] = rB * this.g * gd; oI[s] = ai * 0.5 * gd; oM[s] = bm * 0.35 * (c.clk || 1) + vm * 0.9 * (0.35 + 0.65 * Math.min(1, rpm / 4500)) + fa + ch;
        }
      }
    }
    function ti0(t, m) { if (t > 0) m.tv = t; return m.tv || 0; }
    return Motor;
  })();registerProcessor("motor-r43",class extends AudioWorkletProcessor{constructor(o){super();const p=o.processorOptions;this.m=new Motor(sampleRate,p.c);this.P={rpm:900,thr:0,bst:0,cut:0,pop:0};this.on=1;this.z=0;this.port.onmessage=(e)=>{const d=e.data;if(d.c)this.m.monta(d.c);if(d.P)this.P=d.P;if(d.on!=null)this.on=d.on;if(d.fim)this.fim=1;}}process(i,o){if(this.fim)return false;const O=o[0];if(!this.on){if(this.z>0)return true;for(const c of O)c.fill(0);this.z=1;return true;}this.z=0;try{this.m.roda(O,O[0].length,this.P);for(let k=0;k<O.length;k++){const v=O[k][0];if(!(v>-50&&v<50)){this.m=new Motor(sampleRate,this.m.c);for(const c of O)c.fill(0);break;}}}catch(e){}return true;}});