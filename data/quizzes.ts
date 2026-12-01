export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const quizQuestions: QuizQuestion[] = [
  {
    id: "ipv4-bits-octet",
    question: "Berapa jumlah bit pada alamat IPv4 dan berapa jumlah octet-nya?",
    options: [
      "32 bit dan 4 octet",
      "32 bit dan 8 octet",
      "64 bit dan 4 octet",
      "128 bit dan 4 octet",
    ],
    correctIndex: 0,
    explanation: "Alamat IPv4 memiliki 32 bit yang ditulis sebagai empat octet, masing-masing 8 bit.",
  },
  {
    id: "cidr-mask",
    question: "Subnet mask yang setara dengan prefix /24 adalah ...",
    options: ["255.255.0.0", "255.255.255.0", "255.255.255.128", "255.255.255.252"],
    correctIndex: 1,
    explanation: "Prefix /24 berarti 24 bit pertama bernilai 1, sehingga subnet mask-nya 255.255.255.0.",
  },
  {
    id: "network-address",
    question: "Apa Network Address dari 192.168.1.77/26?",
    options: ["192.168.1.0", "192.168.1.64", "192.168.1.77", "192.168.1.127"],
    correctIndex: 1,
    explanation: "Subnet /26 memiliki blok 64 alamat pada octet terakhir. Angka 77 berada di rentang 64–127, jadi network-nya 192.168.1.64.",
  },
  {
    id: "broadcast-address",
    question: "Apa Broadcast Address dari 10.0.5.130/25?",
    options: ["10.0.5.127", "10.0.5.128", "10.0.5.254", "10.0.5.255"],
    correctIndex: 3,
    explanation: "Subnet /25 memiliki blok 128 alamat. Alamat 130 berada di blok 10.0.5.128–10.0.5.255, sehingga broadcast-nya 10.0.5.255.",
  },
  {
    id: "valid-hosts-26",
    question: "Berapa jumlah host valid pada subnet IPv4 /26?",
    options: ["30", "62", "64", "126"],
    correctIndex: 1,
    explanation: "Prefix /26 menyisakan 6 bit host: 2⁶ = 64 alamat. Setelah network dan broadcast dikecualikan, tersedia 62 host valid.",
  },
  {
    id: "prefix-hosts-50",
    question: "Prefix paling kecil (blok paling hemat) yang menyediakan minimal 50 host valid adalah ...",
    options: ["/27", "/26", "/25", "/24"],
    correctIndex: 1,
    explanation: "/27 menyediakan 30 host valid, sedangkan /26 menyediakan 62 host valid; karena itu /26 adalah blok terkecil yang cukup.",
  },
  {
    id: "vlsm-order",
    question: "Dalam alokasi VLSM, bagaimana urutan kebutuhan subnet umumnya diproses?",
    options: [
      "Dari kebutuhan host terbesar ke terkecil",
      "Dari kebutuhan host terkecil ke terbesar",
      "Berdasarkan urutan alfabet nama subnet",
      "Secara acak selama prefix berbeda",
    ],
    correctIndex: 0,
    explanation: "Alokasikan kebutuhan terbesar lebih dahulu agar blok besar mendapat ruang kontigu dan fragmentasi alamat berkurang.",
  },
  {
    id: "vlsm-25-hosts",
    question: "Prefix terkecil yang dapat menampung 25 host valid dalam subnet IPv4 biasa adalah ...",
    options: ["/28", "/27", "/26", "/25"],
    correctIndex: 1,
    explanation: "/28 hanya menyediakan 14 host valid. /27 menyediakan 30 host valid, jadi /27 adalah prefix terkecil yang cukup.",
  },
  {
    id: "link-30",
    question: "Mengapa subnet /30 sering dipilih untuk link point-to-point IPv4 tradisional?",
    options: [
      "Menyediakan 2 host valid dari 4 alamat total",
      "Menyediakan 30 host valid",
      "Tidak memiliki alamat network dan broadcast",
      "Memiliki 30 alamat total",
    ],
    correctIndex: 0,
    explanation: "/30 menyisakan 2 bit host sehingga ada 4 alamat total; satu alamat network dan satu broadcast menyisakan 2 alamat host valid.",
  },
  {
    id: "mask-28",
    question: "Subnet mask desimal bertitik untuk prefix /28 adalah ...",
    options: ["255.255.255.0", "255.255.255.192", "255.255.255.240", "255.255.255.248"],
    correctIndex: 2,
    explanation: "/28 memiliki 28 bit mask bernilai 1. Octet terakhirnya 11110000 biner, yaitu 240.",
  },
];

export interface PublicQuizQuestion {
  id: string;
  question: string;
  options: string[];
}

export function getPublicQuestions(): PublicQuizQuestion[] {
  return quizQuestions.map(({ id, question, options }) => ({ id, question, options: [...options] }));
}

export interface QuizResult {
  id: string;
  question: string;
  options: string[];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizReport {
  score: number;
  total: number;
  percent: number;
  answered: number;
  results: QuizResult[];
}

export function gradeAnswers(answers: Record<string, unknown>): QuizReport {
  const results = quizQuestions.map((item) => {
    const value = answers[item.id];
    const selectedIndex =
      typeof value === "number" && Number.isInteger(value) && value >= 0 && value < item.options.length
        ? value
        : null;
    return {
      id: item.id,
      question: item.question,
      options: [...item.options],
      selectedIndex,
      correctIndex: item.correctIndex,
      isCorrect: selectedIndex === item.correctIndex,
      explanation: item.explanation,
    };
  });
  const score = results.filter((result) => result.isCorrect).length;
  const total = results.length;
  return {
    score,
    total,
    percent: total === 0 ? 0 : Math.round((score / total) * 100),
    answered: results.filter((result) => result.selectedIndex !== null).length,
    results,
  };
}
