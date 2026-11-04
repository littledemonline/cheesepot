// 3x3 틱택토 (Tic-Tac-Toe) 규칙 및 승리 판정 엔진

export const BOARD_SIZE = 3;

// 좌표를 'A1', 'B2' 등의 문자열로 변환 (x: 0~2 -> A~C, y: 0~2 -> 1~3)
export const toCoordString = (x, y) => {
  const col = String.fromCharCode(65 + x); // A, B, C
  const row = (y + 1).toString(); // 1, 2, 3
  return `${col}${row}`;
};

// 'A1', 'B2' 또는 숫자 '1'~'9' 입력을 { x, y }로 파싱
export const parseCoordString = (str) => {
  if (!str || typeof str !== 'string') return null;
  const cleaned = str.trim().toUpperCase();

  // 1) 'A1', 'B2', 'C3' 파싱
  const match = cleaned.match(/^([A-C])([1-3])$/);
  if (match) {
    const x = match[1].charCodeAt(0) - 65; // A:0, B:1, C:2
    const y = parseInt(match[2], 10) - 1;  // 1:0, 2:1, 3:2
    return { x, y };
  }

  // 2) 숫자 1~9 키패드형 입력 파싱 지원 (1~3: 1행, 4~6: 2행, 7~9: 3행)
  const numMatch = cleaned.match(/^([1-9])$/);
  if (numMatch) {
    const num = parseInt(numMatch[1], 10) - 1; // 0 ~ 8
    const y = Math.floor(num / 3);
    const x = num % 3;
    return { x, y };
  }

  return null;
};

// 8가지 승리 라인 (가로 3, 세로 3, 대각선 2)
export const WIN_LINES = [
  // 가로 3개
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }],
  [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  [{ x: 0, y: 2 }, { x: 1, y: 2 }, { x: 2, y: 2 }],
  // 세로 3개
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }],
  [{ x: 1, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 2 }],
  [{ x: 2, y: 0 }, { x: 2, y: 1 }, { x: 2, y: 2 }],
  // 대각선 2개
  [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }],
  [{ x: 2, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 2 }],
];

// 승리 판정 함수
export const checkWin = (board) => {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    const valA = board[a.y]?.[a.x];
    const valB = board[b.y]?.[b.x];
    const valC = board[c.y]?.[c.x];

    if (valA && valA === valB && valB === valC) {
      return {
        isWin: true,
        winner: valA, // 'O' or 'X'
        line: line
      };
    }
  }
  return { isWin: false, winner: null, line: [] };
};

// 무승부 판정 (9칸 모두 채워지고 승리자 없음)
export const checkDraw = (board) => {
  const isFull = board.every(row => row.every(cell => cell !== null));
  if (!isFull) return false;
  const winResult = checkWin(board);
  return !winResult.isWin;
};
