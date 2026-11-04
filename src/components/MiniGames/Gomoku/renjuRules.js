// 15x15 표준 오목 렌주룰(Renju Rule) 및 승리 판정 엔진

export const BOARD_SIZE = 15;

// 좌표를 'H8' 형태의 문자열로 변환 (x: 0~14 -> A~O, y: 0~14 -> 1~15)
export const toCoordString = (x, y) => {
  const col = String.fromCharCode(65 + x); // A~O
  const row = (y + 1).toString(); // 1~15
  return `${col}${row}`;
};

// 'H8', 'A1' 등의 문자열을 { x, y }로 파싱
export const parseCoordString = (str) => {
  if (!str || typeof str !== 'string') return null;
  const match = str.trim().toUpperCase().match(/^([A-O])([1-9]|1[0-5])$/);
  if (!match) return null;
  const x = match[1].charCodeAt(0) - 65;
  const y = parseInt(match[2], 10) - 1;
  if (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
    return { x, y };
  }
  return null;
};

// 4방향 벡터 (가로, 세로, 우하 대각선, 우상 대각선)
const DIRECTIONS = [
  { dx: 1, dy: 0 },   // 가로 (-)
  { dx: 0, dy: 1 },   // 세로 (|)
  { dx: 1, dy: 1 },   // 우하 대각선 (\)
  { dx: 1, dy: -1 }   // 우상 대각선 (/)
];

const isValid = (x, y) => x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;

// 특정 방향으로 연속된 동일한 돌 개수 세기
export const countConsecutive = (board, x, y, dx, dy, color) => {
  let count = 0;
  let cx = x + dx;
  let cy = y + dy;
  while (isValid(cx, cy) && board[cy][cx] === color) {
    count++;
    cx += dx;
    cy += dy;
  }
  return count;
};

// 5목 승리 판정 (착수 후 확인)
// 흑돌: 렌주룰 상 '정확히 5목'만 승리 (6목 이상 장목은 금수이므로 무효/패배)
// 백돌: 5목은 물론 6목 이상(장목)도 승리 인정!
export const checkWin = (board, x, y, color) => {
  for (const { dx, dy } of DIRECTIONS) {
    const forward = countConsecutive(board, x, y, dx, dy, color);
    const backward = countConsecutive(board, x, y, -dx, -dy, color);
    const total = 1 + forward + backward;

    if (color === 'black') {
      if (total === 5) {
        // 승리한 5개 돌의 좌표 목록 반환
        const line = [];
        for (let i = -backward; i <= forward; i++) {
          line.push({ x: x + dx * i, y: y + dy * i });
        }
        return { isWin: true, line };
      }
    } else {
      // 백돌은 5목 이상이면 모두 승리
      if (total >= 5) {
        const line = [];
        for (let i = -backward; i <= forward; i++) {
          line.push({ x: x + dx * i, y: y + dy * i });
        }
        return { isWin: true, line };
      }
    }
  }
  return { isWin: false, line: [] };
};

// ---------------------------------------------------------------------------
// 렌주룰 금수 판정 (흑돌 전용)
// 1. 장목 (Overline, 6목 이상)
// 2. 4-4 (사사)
// 3. 3-3 (삼삼)
// ---------------------------------------------------------------------------

// 1) 장목 확인 (6목 이상)
const checkOverline = (board, x, y) => {
  for (const { dx, dy } of DIRECTIONS) {
    const forward = countConsecutive(board, x, y, dx, dy, 'black');
    const backward = countConsecutive(board, x, y, -dx, -dy, 'black');
    if (1 + forward + backward > 5) {
      return true;
    }
  }
  return false;
};

// 가상의 착수 후 특정 방향에서 형성되는 4 확인
const isFour = (board, x, y, dx, dy) => {
  let count = 1;
  let emptyCount = 0;

  // 정방향 탐색
  let cx = x + dx;
  let cy = y + dy;
  let openEnds = 0;

  while (isValid(cx, cy) && board[cy][cx] === 'black') {
    count++;
    cx += dx;
    cy += dy;
  }
  if (isValid(cx, cy) && board[cy][cx] === null) {
    openEnds++;
  }

  // 역방향 탐색
  cx = x - dx;
  cy = y - dy;
  while (isValid(cx, cy) && board[cy][cx] === 'black') {
    count++;
    cx -= dx;
    cy -= dy;
  }
  if (isValid(cx, cy) && board[cy][cx] === null) {
    openEnds++;
  }

  // 4개의 흑돌이 연속되고 한쪽이라도 뚫려 있으면 4
  return count === 4 && openEnds >= 1;
};

// 가상의 착수 후 특정 방향에서 형성되는 열린 3(Open Three) 확인
const isOpenThree = (board, x, y, dx, dy) => {
  const line = [];
  // 현재 위치 기준 -4 ~ +4 범위 추출
  for (let i = -4; i <= 4; i++) {
    const cx = x + dx * i;
    const cy = y + dy * i;
    if (isValid(cx, cy)) {
      line.push({ offset: i, val: board[cy][cx] });
    } else {
      line.push({ offset: i, val: 'wall' });
    }
  }

  // 열린 3 패턴 체크:
  // - .XXX. (열린 3)
  // - .X.XX. 또는 .XX.X. (뛰어 삼)
  const centerIdx = line.findIndex(p => p.offset === 0);
  if (centerIdx === -1) return false;

  // 중심 9칸 슬라이스 문자열 표현 (B: black, .: null, W: white/wall)
  const pattern = line.map(p => p.val === 'black' ? 'B' : p.val === null ? '.' : 'W').join('');

  // 표준 열린 3 패턴들
  const openThreeSubstrings = [
    '.BBB.',
    '.B.BB.',
    '.BB.B.'
  ];

  for (const pat of openThreeSubstrings) {
    let searchPos = 0;
    while ((searchPos = pattern.indexOf(pat, searchPos)) !== -1) {
      const matchStart = searchPos;
      const matchEnd = searchPos + pat.length - 1;
      // 중심 착수점(offset 0)이 이 패턴의 흑돌 위치에 포함되어 있는지 확인
      if (centerIdx >= matchStart && centerIdx <= matchEnd) {
        return true;
      }
      searchPos++;
    }
  }

  return false;
};

// 흑돌 금수 통합 판정 함수
// 반환: { isForbidden: boolean, reason: '3-3' | '4-4' | '장목' | null }
export const checkRenjuForbidden = (board, x, y) => {
  // 이미 돌이 놓여진 자리는 착수 불가
  if (board[y][x] !== null) {
    return { isForbidden: true, reason: 'occupied' };
  }

  // 임시로 돌을 놓아봄
  const tempBoard = board.map(row => [...row]);
  tempBoard[y][x] = 'black';

  // 1. 5목이 완성되면 3-3이나 4-4여도 렌주룰 상 승리가 우선! (단, 6목 이상 장목은 제외)
  let exactFive = false;
  let hasOverline = false;

  for (const { dx, dy } of DIRECTIONS) {
    const forward = countConsecutive(tempBoard, x, y, dx, dy, 'black');
    const backward = countConsecutive(tempBoard, x, y, -dx, -dy, 'black');
    const total = 1 + forward + backward;
    if (total === 5) exactFive = true;
    if (total > 5) hasOverline = true;
  }

  // 6목 이상 장목이면 무조건 금수!
  if (hasOverline) {
    return { isForbidden: true, reason: '장목 (6목 이상)' };
  }

  // 정확히 5목이면 금수 예외로 승리 인정
  if (exactFive) {
    return { isForbidden: false, reason: null };
  }

  // 2. 4-4 (사사) 금수 판정
  let fourCount = 0;
  for (const { dx, dy } of DIRECTIONS) {
    if (isFour(tempBoard, x, y, dx, dy)) {
      fourCount++;
    }
  }
  if (fourCount >= 2) {
    return { isForbidden: true, reason: '4-4 (사사 금수)' };
  }

  // 3. 3-3 (삼삼) 금수 판정
  let threeCount = 0;
  for (const { dx, dy } of DIRECTIONS) {
    if (isOpenThree(tempBoard, x, y, dx, dy)) {
      threeCount++;
    }
  }
  if (threeCount >= 2) {
    return { isForbidden: true, reason: '3-3 (삼삼 금수)' };
  }

  return { isForbidden: false, reason: null };
};
