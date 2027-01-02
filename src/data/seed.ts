import { createMockData } from "./mockData.ts";
import { sha256Hex } from "./sha256.ts";

/** Demo platform administrators: they reach the /administrator area. */
export const DEMO_PLATFORM_ADMINS: readonly string[] = [
  "americo@omniscience.co.mz",
];

class MockSeed {
  [key: string]: any;

  D: ReturnType<typeof createMockData>;

  constructor(records: ReturnType<typeof createMockData>) {
    this.D = records;
  }

  h(s: string) {
    let x = 0;
    for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 9973;
    return x;
  }

  aData() {
    const D = this.D;
    [
      [
        "omniscience-matola",
        "Av. Patrice Lumumba, 1240, Matola",
        "400123456",
        "84 300 1200",
        "matola@omniscience.co.mz",
        500,
      ],
      [
        "omniscience-maputo",
        "Rua da Malhangalene, 88, Maputo",
        "400123457",
        "84 300 1300",
        "maputo@omniscience.co.mz",
        600,
      ],
      [
        "saber-mais-beira",
        "Av. Eduardo Mondlane, 410, Beira",
        "400765321",
        "86 410 2200",
        "geral@sabermais.co.mz",
        450,
      ],
    ].forEach(([slug, addr, nuit, phone, email, fee], i) => {
      Object.assign(D.tenants[i], {
        slug,
        addr,
        nuit,
        phone,
        email,
        fee,
        status: "active",
      });
    });
    const F = {
      dash: "full",
      stu: "full",
      insc: "full",
      cur: "full",
      att: "full",
      grd: "full",
      pay: "full",
      exp: "full",
      rep: "full",
      set: "full",
      aud: "full",
    };
    const roles = [
      {
        id: "gestor",
        name: "Gestor principal",
        desc: "Acesso total ao centro e à configuração",
        system: true,
        c: 0,
        perms: { ...F },
      },
      {
        id: "secretaria",
        name: "Secretaria",
        desc: "Atendimento, inscrições e cobranças",
        system: true,
        c: 1,
        perms: {
          dash: "read",
          stu: "full",
          insc: "full",
          cur: "read",
          att: "read",
          grd: "read",
          pay: "reg",
          exp: "reg",
          rep: "none",
          set: "none",
          aud: "none",
        },
      },
      {
        id: "professor",
        name: "Professor",
        desc: "Só as turmas que lhe foram atribuídas",
        system: true,
        c: 2,
        perms: {
          dash: "asg",
          stu: "asg",
          insc: "none",
          cur: "asg",
          att: "asg",
          grd: "asg",
          pay: "none",
          exp: "none",
          rep: "none",
          set: "none",
          aud: "none",
        },
      },
    ];
    const M = "omniscience-matola",
      P = "omniscience-maputo",
      B = "saber-mais-beira";
    const users = (
      [
        [
          "u1",
          "Américo Chaquisse",
          "americo@omniscience.co.mz",
          "84 300 1201",
          { [M]: "gestor", [P]: "gestor" },
          true,
        ],
        [
          "u2",
          "Yolanda Mabunda",
          "yolanda@omniscience.co.mz",
          "84 220 4410",
          { [M]: "secretaria" },
          false,
        ],
        [
          "u3",
          "Valter Xirinda",
          "valter@omniscience.co.mz",
          "84 611 0932",
          { [M]: "professor", [P]: "professor" },
          false,
        ],
        [
          "u4",
          "Olívia Alejo",
          "olivia@omniscience.co.mz",
          "87 554 2210",
          { [M]: "professor" },
          false,
        ],
        [
          "u5",
          "Gerson Ribeiro",
          "gerson@omniscience.co.mz",
          "84 112 7765",
          { [M]: "professor" },
          false,
        ],
        [
          "u6",
          "Argélio Pascoal",
          "argelio@omniscience.co.mz",
          "86 330 1189",
          { [M]: "professor" },
          false,
        ],
        [
          "u7",
          "Laércio Nhaca",
          "laercio@omniscience.co.mz",
          "84 908 3321",
          { [M]: "professor" },
          false,
        ],
        [
          "u8",
          "Celeste Muianga",
          "celeste@omniscience.co.mz",
          "84 771 2034",
          { [M]: "secretaria", [P]: "secretaria" },
          true,
        ],
        [
          "u9",
          "Pedro Langa",
          "pedro@omniscience.co.mz",
          "87 201 4456",
          { [P]: "secretaria" },
          false,
          "suspended",
        ],
        [
          "u10",
          "Laura Sitoe",
          "laura@sabermais.co.mz",
          "86 445 9012",
          { [B]: "gestor" },
          true,
        ],
      ] as Array<
        [
          string,
          string,
          string,
          string,
          Record<string, string>,
          boolean,
          string?,
        ]
      >
    ).map(([id, name, email, phone, cen, mfa, status], i) => ({
      id,
      name,
      email,
      phone,
      cen,
      mfa,
      status: status || "active",
      auth: "google",
      created: [
        "12 Jan 2024",
        "03 Fev 2024",
        "15 Mar 2024",
        "08 Jan 2025",
        "20 Jan 2025",
        "02 Fev 2025",
        "10 Fev 2025",
        "05 Mai 2025",
        "18 Jun 2025",
        "01 Ago 2025",
      ][i],
      pwChanged: [
        "—",
        "14 Ago 2026",
        "—",
        "02 Jul 2026",
        "21 Mai 2026",
        "30 Jun 2026",
        "11 Set 2026",
        "—",
        "03 Mar 2026",
        "—",
      ][i],
    }));
    const invites = [
      {
        id: "i1",
        email: "helena.macamo@gmail.com",
        name: "Helena Macamo",
        role: "professor",
        centre: M,
        sent: "2026-09-28T08:20:00Z",
        emailed: "2026-09-28T08:20:00Z",
        by: "Américo Chaquisse",
      },
      {
        id: "i2",
        email: "contabilidade@omniscience.co.mz",
        name: "",
        role: "secretaria",
        centre: M,
        sent: "2026-09-30T13:05:00Z",
        emailed: "2026-09-30T13:05:00Z",
        by: "Américo Chaquisse",
      },
      {
        id: "i3",
        email: "joao.cumbe@outlook.com",
        name: "João Cumbe",
        role: "professor",
        centre: P,
        sent: "2026-09-25T09:40:00Z",
        emailed: "2026-09-25T09:40:00Z",
        by: "Américo Chaquisse",
      },
    ];
    const AU = [
      [
        "2026-10-01 16:38",
        "Yolanda Mabunda",
        "pay",
        "Mensalidades",
        "Pagamento registado · Esmeralda Matimbe · Mensalidade de Setembro · 850 MT",
        M,
        "",
        "Recibo 2026/1042 · M-Pesa",
      ],
      [
        "2026-10-01 16:37",
        "Yolanda Mabunda",
        "pay",
        "Mensalidades",
        "Pagamento registado · Yuri Tembe · Mensalidade de Setembro · 850 MT",
        M,
        "",
        "Recibo 2026/1040 · e-Mola",
      ],
      [
        "2026-10-01 15:02",
        "Gerson Ribeiro",
        "update",
        "Presenças",
        "Presenças marcadas · Informática 1º Nível · 12 estudantes",
        M,
        "",
        "11 presentes · 1 falta",
      ],
      [
        "2026-10-01 09:41",
        "Celeste Muianga",
        "export",
        "Relatórios",
        "Relatório de facturação exportado em Excel",
        M,
        "",
        "",
      ],
      [
        "2026-10-01 08:12",
        "Valter Xirinda",
        "login",
        "Sessão",
        "Início de sessão",
        M,
        "",
        "",
      ],
      [
        "2026-10-01 07:58",
        "Américo Chaquisse",
        "login",
        "Sessão",
        "Início de sessão · verificação em dois passos",
        M,
        "",
        "",
      ],
      [
        "2026-09-30 18:20",
        "Américo Chaquisse",
        "perm",
        "Centros e acessos",
        "Convite enviado · contabilidade@omniscience.co.mz · Secretaria",
        M,
        "",
        "Secretaria",
      ],
      [
        "2026-09-30 17:05",
        "Celeste Muianga",
        "create",
        "Despesas",
        "Despesa registada · IRPS · 3º trimestre · 6.600 MT",
        M,
        "",
        "Paga · Transferência",
      ],
      [
        "2026-09-30 16:44",
        "Celeste Muianga",
        "pay",
        "Despesas",
        "Salários de Setembro confirmados · 4 despesas",
        M,
        "Previstas",
        "Pagas",
      ],
      [
        "2026-09-29 11:30",
        "Yolanda Mabunda",
        "cancel",
        "Mensalidades",
        "Cobrança anulada · Fernando Mandlate · Mensalidade de Agosto · Desistência do estudante",
        M,
        "Em atraso",
        "Anulado",
      ],
      [
        "2026-09-29 10:02",
        "Yolanda Mabunda",
        "create",
        "Estudantes",
        "Estudante registado · Klaus Daniel Macuacua (STU01402)",
        M,
        "",
        "Inglês 1º Nível",
      ],
      [
        "2026-09-28 19:10",
        "Américo Chaquisse",
        "perm",
        "Centros e acessos",
        "Convite enviado · helena.macamo@gmail.com · Professor",
        M,
        "",
        "Professor",
      ],
      [
        "2026-09-28 14:22",
        "Argélio Pascoal",
        "update",
        "Avaliações",
        "Notas lançadas · Admissão · Matemática · Teste 2",
        M,
        "",
        "5 notas",
      ],
      [
        "2026-09-27 12:00",
        "Américo Chaquisse",
        "update",
        "Cursos e turmas",
        "Turma editada · Informática 1º Nível · 17:40",
        M,
        "Capacidade 10",
        "Capacidade 12",
      ],
      [
        "2026-09-26 09:15",
        "Américo Chaquisse",
        "perm",
        "Centros e acessos",
        "Papel alterado · Pedro Langa · suspenso",
        P,
        "Activo",
        "Suspenso",
      ],
      [
        "2026-09-25 16:48",
        "Celeste Muianga",
        "create",
        "Despesas",
        "Dívida registada · Panfletos · cursos de Outubro · 3.800 MT",
        M,
        "",
        "Por pagar · vence 25 Set",
      ],
      [
        "2026-09-25 08:30",
        "Laura Sitoe",
        "login",
        "Sessão",
        "Início de sessão",
        B,
        "",
        "",
      ],
      [
        "2026-09-24 15:12",
        "Yolanda Mabunda",
        "update",
        "Estudantes",
        "Encarregado actualizado · Célia Mazive",
        M,
        "84 300 0000",
        "87 334 5120",
      ],
      [
        "2026-09-24 10:01",
        "Américo Chaquisse",
        "perm",
        "Centros e acessos",
        "Permissões alteradas · Secretaria · Despesas",
        M,
        "Leitura",
        "Registar",
      ],
      [
        "2026-09-23 18:40",
        "Desconhecido",
        "login",
        "Sessão",
        "Tentativa de sessão falhada · pedro@omniscience.co.mz (3ª)",
        P,
        "",
        "Conta bloqueada 15 min",
      ],
      [
        "2026-09-22 13:05",
        "Américo Chaquisse",
        "update",
        "Cursos e turmas",
        "Plano de avaliação alterado · Inglês Essencial",
        M,
        "3 tipos",
        "3 tipos · pesos 40/20/40",
      ],
      [
        "2026-09-20 11:11",
        "Laura Sitoe",
        "create",
        "Estudantes",
        "6 estudantes importados de Excel",
        B,
        "",
        "6 registos",
      ],
      [
        "2026-09-19 09:02",
        "Américo Chaquisse",
        "delete",
        "Centros e acessos",
        "Acesso removido · Rita Nhantumbo · Omniscience Maputo",
        P,
        "Secretaria",
        "Sem acesso",
      ],
      [
        "2026-09-18 16:30",
        "Yolanda Mabunda",
        "cancel",
        "Mensalidades",
        "Pagamento anulado · Milena Gume · Mensalidade de Agosto · Pagamento duplicado",
        M,
        "Pago",
        "Em atraso",
      ],
    ];
    const audit = AU.map(
      ([ts, user, act, mod, desc, centre, before, after], i) => ({
        id: "a" + i,
        ts,
        user,
        act,
        mod,
        desc,
        centre,
        before,
        after,
        ip: ["41.220.12.8", "197.218.4.77", "41.94.130.2", "105.27.66.140"][
          i % 4
        ],
        dev: [
          "Chrome · Windows",
          "Safari · iPhone",
          "Chrome · Android",
          "Edge · Windows",
        ][i % 4],
      }),
    );
    const signIns = (
      [
        ["u1", "2026-10-01T07:58:12Z"],
        ["u1", "2026-09-30T18:21:40Z"],
        ["u2", "2026-10-01T07:45:03Z"],
        ["u8", "2026-10-01T07:40:55Z"],
        ["u3", "2026-10-01T06:12:31Z"],
      ] as const
    ).map(([userId, at], i) => {
      const user = users.find((item) => item.id === userId)!;
      const issued = Date.parse(at) - 60_000;
      return {
        id: "l" + (i + 1),
        userId,
        userName: user.name,
        email: user.email,
        at,
        fingerprint: sha256Hex("seed-token-" + (i + 1)),
        issuedAt: new Date(issued).toISOString().replace(".000", ""),
        expiresAt: new Date(issued + 3_600_000)
          .toISOString()
          .replace(".000", ""),
      };
    });
    // Users who never signed in have no last login.
    for (const { userId, at } of signIns) {
      const user = users.find((item) => item.id === userId)! as {
        last?: string;
      };
      if (!user.last || user.last < at) user.last = at;
    }
    this._A = {
      roles,
      users,
      invites,
      audit,
      signIns,
    };
    return this._A;
  }
  xData() {
    const p2 = (x) => String(x).padStart(2, "0");
    const R = (
      [
        [
          "r1",
          "ren",
          "Renda das instalações",
          "Imobiliária Lumumba",
          15000,
          5,
          "Transferência",
          0,
          1,
        ],
        [
          "r2",
          "sal",
          "Salário · Valter Xirinda",
          "Folha de salários",
          12000,
          30,
          "Transferência",
          0,
          1,
        ],
        [
          "r3",
          "sal",
          "Salário · Olívia Alejo",
          "Folha de salários",
          11000,
          30,
          "Transferência",
          0,
          1,
        ],
        [
          "r4",
          "sal",
          "Salário · Gerson Ribeiro",
          "Folha de salários",
          12500,
          30,
          "Transferência",
          0,
          8,
        ],
        [
          "r5",
          "com",
          "Comissão · Laércio Nhaca (30%)",
          "Explicações 12ª",
          4500,
          30,
          "M-Pesa",
          1,
          1,
        ],
        [
          "r6",
          "ene",
          "Electricidade · EDM",
          "EDM · Credelec",
          3200,
          10,
          "M-Pesa",
          1,
          1,
        ],
        ["r7", "ene", "Água · FIPAG", "FIPAG", 650, 12, "M-Pesa", 0, 1],
        [
          "r8",
          "net",
          "Internet · Fibra 50 Mbps",
          "TVCabo",
          2480,
          24,
          "Transferência",
          0,
          1,
        ],
        [
          "r9",
          "sw",
          "Plataforma de gestão",
          "Dondzisa",
          2000,
          20,
          "Transferência",
          0,
          1,
        ],
        ["r10", "sw", "Pacote SMS", "Mozesms", 850, 18, "M-Pesa", 0, 3],
        [
          "r11",
          "lim",
          "Segurança nocturna",
          "Guarda · Sr. Mavie",
          4000,
          28,
          "Numerário",
          0,
          1,
        ],
        [
          "r12",
          "lim",
          "Limpeza das instalações",
          "Dona Ana Cossa",
          2500,
          28,
          "Numerário",
          0,
          1,
        ],
        [
          "r13",
          "ban",
          "Manutenção de conta",
          "BCI",
          350,
          1,
          "Débito directo",
          0,
          1,
        ],
      ] as Array<
        [string, string, string, string, number, number, string, number, number]
      >
    ).map(([id, cat, title, supplier, amt, day, method, vari, start]) => ({
      id,
      cat,
      title,
      supplier,
      amt,
      day,
      method,
      vari: !!vari,
      start,
      active: true,
    }));
    const L = [];
    let n = 0;
    const add = (o) =>
      L.push({
        id: "x" + ++n,
        docs: [],
        notes: "",
        ref: "",
        reason: "",
        note: "",
        ...o,
      });
    for (let m = 1; m <= 10; m++)
      R.forEach((r) => {
        if (m < r.start) return;
        const due =
            "2026-" + p2(m) + "-" + p2(Math.min(r.day, m === 2 ? 28 : 30)),
          hh = this.h(r.id + "m" + m);
        const amt = r.vari
          ? Math.round((r.amt * (0.85 + (hh % 30) / 100)) / 10) * 10
          : r.amt;
        let status = due > "2026-10-01" ? "expected" : "paid";
        if (m === 9 && r.id === "r6") status = "due";
        add({
          cat: r.cat,
          title: r.title,
          supplier: r.supplier,
          amt,
          due,
          paid: status === "paid" ? due : "",
          method: status === "paid" ? r.method : "",
          recId: r.id,
          status,
          ref:
            status === "paid" && r.method !== "Numerário"
              ? "TX" + ((hh * 7919) % 9999999)
              : "",
          docs:
            status === "paid" && hh % 3 === 0
              ? [
                  {
                    name:
                      "recibo-" +
                      r.title.split(" ")[0].toLowerCase() +
                      "-" +
                      p2(m) +
                      "-2026.pdf",
                    size: 120 + (hh % 300) + " KB",
                  },
                ]
              : [],
        });
      });
    (
      [
        [
          1,
          8,
          "eq",
          "Computadores portáteis (2)",
          "Computer Store Maputo",
          54000,
          "Transferência",
        ],
        [
          1,
          14,
          "did",
          "Livros de Inglês · Oxford",
          "Livraria Escolar",
          8600,
          "Transferência",
        ],
        [
          1,
          20,
          "imp",
          "Licença de actividade",
          "Município da Matola",
          3500,
          "Numerário",
        ],
        [
          2,
          3,
          "cons",
          "Papel A4 e toners",
          "Papelaria Académica",
          3200,
          "M-Pesa",
        ],
        [
          2,
          10,
          "mkt",
          "Panfletos · início do ano lectivo",
          "Gráfica Moderna",
          4500,
          "Transferência",
        ],
        [
          2,
          22,
          "man",
          "Pintura da Sala 2",
          "Sr. Tembe (empreiteiro)",
          7800,
          "Numerário",
        ],
        [3, 6, "did", "Dicionários", "Livraria Escolar", 2400, "M-Pesa"],
        [3, 15, "tra", "Combustível · entregas", "Petromoc", 1500, "Numerário"],
        [
          3,
          31,
          "imp",
          "IRPS · 1º trimestre",
          "Autoridade Tributária",
          6200,
          "Transferência",
        ],
        [
          4,
          9,
          "eq",
          "Router e switch",
          "Computer Store Maputo",
          5600,
          "Transferência",
        ],
        [
          4,
          17,
          "cons",
          "Marcadores e apagadores",
          "Papelaria Académica",
          1100,
          "Numerário",
        ],
        [4, 25, "mkt", "Anúncio Facebook", "Meta", 1800, "Cartão"],
        [
          5,
          7,
          "man",
          "Reparação de cadeiras",
          "Carpintaria Boa Obra",
          2300,
          "Numerário",
        ],
        [
          5,
          16,
          "out",
          "Lanche · reunião de pais",
          "Pastelaria Mimo",
          1650,
          "M-Pesa",
        ],
        [
          5,
          21,
          "did",
          "Fotocópias de fichas",
          "Copy Center",
          2100,
          "Numerário",
        ],
        [
          6,
          4,
          "mkt",
          "Banner · cursos de férias",
          "Gráfica Moderna",
          3400,
          "Transferência",
        ],
        [
          6,
          12,
          "eq",
          "Ar condicionado · Sala 3",
          "Frio Total",
          24500,
          "Transferência",
        ],
        [
          6,
          30,
          "imp",
          "IRPS · 2º trimestre",
          "Autoridade Tributária",
          6400,
          "Transferência",
        ],
        [
          7,
          8,
          "cons",
          "Consumíveis de escritório",
          "Papelaria Académica",
          1350,
          "M-Pesa",
        ],
        [
          7,
          18,
          "tra",
          "Transporte · visita de estudo",
          "Transportes Nhantumbo",
          4200,
          "Numerário",
        ],
        [
          7,
          23,
          "did",
          "Material de laboratório",
          "Lab Equip Moçambique",
          3800,
          "Transferência",
        ],
        [
          8,
          5,
          "man",
          "Obras · casa de banho",
          "Sr. Tembe (empreiteiro)",
          9800,
          "Numerário",
        ],
        [8, 14, "mkt", "Spot na rádio", "Rádio Cidade", 5000, "Transferência"],
        [
          8,
          27,
          "out",
          "Seguro do equipamento",
          "Hollard Seguros",
          2900,
          "Transferência",
        ],
        [
          9,
          3,
          "man",
          "Estrutura metálica das torres decorativas",
          "Serralharia Matola",
          4700,
          "Numerário",
        ],
        [
          9,
          12,
          "eq",
          "Projector Epson EB-E01",
          "Computer Store Maputo",
          18500,
          "Transferência",
        ],
        [
          9,
          15,
          "cons",
          "Consumíveis · 4 caixas de marcadores Deli",
          "Papelaria Académica",
          1400,
          "Numerário",
        ],
        [
          9,
          30,
          "imp",
          "IRPS · 3º trimestre",
          "Autoridade Tributária",
          6600,
          "Transferência",
        ],
        [
          9,
          25,
          "mkt",
          "Panfletos · cursos de Outubro",
          "Gráfica Moderna",
          3800,
          "",
          "due",
        ],
        [
          9,
          19,
          "out",
          "Lanche · dia do estudante",
          "Pastelaria Mimo",
          2200,
          "",
          "cancel",
          {
            reason: "Despesa adiada",
            note: "Evento transferido para Novembro",
          },
        ],
        [
          10,
          10,
          "did",
          "Livros de Inglês 3º nível",
          "Livraria Escolar",
          7200,
          "",
          "due",
        ],
        [
          10,
          15,
          "man",
          "Manutenção do ar condicionado",
          "Frio Total",
          3500,
          "",
          "due",
        ],
        [
          10,
          20,
          "eq",
          "Impressora multifunções (prestação 2/3)",
          "Computer Store Maputo",
          6000,
          "",
          "due",
        ],
      ] as Array<
        [
          number,
          number,
          string,
          string,
          string,
          number,
          string,
          string,
          { reason: string; note: string }?,
        ]
      >
    ).forEach(([m, d, cat, title, supplier, amt, method, status, x]) => {
      const due = "2026-" + p2(m) + "-" + p2(d),
        st = status || "paid",
        hh = this.h(title);
      add({
        cat,
        title,
        supplier,
        amt,
        due,
        paid: st === "paid" ? due : "",
        method: st === "paid" ? method : "",
        status: st,
        ref:
          st === "paid" && method !== "Numerário"
            ? "TX" + ((hh * 7919) % 9999999)
            : "",
        docs:
          st !== "cancel" && hh % 2
            ? [
                {
                  name:
                    "factura-" +
                    supplier.split(" ")[0].toLowerCase() +
                    "-" +
                    p2(m) +
                    ".pdf",
                  size: 90 + (hh % 400) + " KB",
                },
              ]
            : [],
        ...(x || {}),
      });
    });
    this._X = { L, R };
    return this._X;
  }
}

export function createSeedData() {
  const seed = new MockSeed(createMockData());
  seed.D.rooms = [...new Set(seed.D.turmas.map((turma) => turma.room))]
    .filter(Boolean)
    .map((name, index) => ({
      id: `room${index + 1}`,
      name,
      capacity: Math.max(
        ...seed.D.turmas
          .filter((turma) => turma.room === name)
          .map((turma) => turma.cap),
      ),
    }));
  const admin = seed.aData();
  for (const turma of [...seed.D.turmas, ...seed.D.pastTurmas]) {
    const room = seed.D.rooms.find((entry) => entry.name === turma.room);
    if (room) turma.cap = room.capacity;
    const matches = admin.users.filter((user) => user.name === turma.prof);
    if (matches.length === 1)
      (turma as typeof turma & { profId?: string }).profId = matches[0].id;
  }
  // Centre counts follow the data, as the database derives them: the demo
  // records all belong to the first centre; the others start empty.
  seed.D.tenants.forEach((tenant, index) => {
    Object.assign(tenant, {
      n: index === 0 ? seed.D.students.length : 0,
      nt: index === 0 ? seed.D.turmas.length : 0,
      nu: admin.users.filter((user) => user.cen?.[(tenant as any).slug]).length,
    });
  });
  return { records: seed.D, admin, finance: seed.xData() };
}
