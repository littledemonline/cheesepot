// Hangul Initial Consonant (초성) Extractor and Sanitizer
const CHOSEONG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
];

export function isKoreanWord(str) {
  return /[가-힣]/.test(str);
}

export function getChoseong(str) {
  let result = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    // 한글 음절 범위 0xAC00(44032) ~ 0xD7A3(55203)
    if (code >= 44032 && code <= 55203) {
      const choseongIndex = Math.floor((code - 44032) / 588);
      result += CHOSEONG[choseongIndex];
    } else {
      result += str[i];
    }
  }
  return result;
}

// 띄어쓰기 및 특수문자 제거 후 정답 판정용 정규화
export function normalizeAnswer(str) {
  if (!str) return '';
  return str.toLowerCase().replace(/[\s\-_.,!?~^]/g, '');
}

// 게임 및 주요 약칭/동의어 매핑 (줄임말, 영어<->한글 발음 인정)
export const ALIAS_MAP = {
  // 🎮 게임 약칭 & 별칭
  'gta': ['지티에이', 'gta', '그타', '지티에이5', 'gta5'],
  'doom': ['둠', 'doom'],
  'babaisyou': ['바바이즈유', '바바', '바보이즈미'],
  '리그오브레전드': ['롤', 'lol', 'leagueoflegends', 'league'],
  '스타크래프트': ['스타', 'starcraft'],
  '오버워치': ['옵치', 'overwatch', '오버워치2', '옵치2'],
  '던전앤파이터': ['던파', 'dnf'],
  '배틀그라운드': ['배그', 'pubg'],
  '메이플스토리': ['메이플', 'maplestory'],
  '사이버펑크2077': ['사이버펑크', '사펑', 'cyberpunk'],
  '데드바이데이라이트': ['데바데'],
  '모여봐요동물의숲': ['동물의숲', '동숲', '모동숲'],
  '갓오브워': ['godofwar'],
  '데이브더다이버': ['데더다', 'davethediver'],
  '디제이맥스': ['디맥', 'djmax'],
  '포켓몬스터': ['포켓몬', 'pokemon'],
  '로블록스': ['로블', 'roblox'],
  '마인크래프트': ['마크', 'minecraft'],
  '피파온라인': ['피파', 'fc온라인', 'fifa'],
  '아이작의번제': ['아이작', 'isaac'],
  '불과얼음의춤': ['얼불춤'],
  '슈퍼로봇대전': ['슈로대'],
  '메탈기어솔리드': ['메기솔', 'metalgear'],
  '어몽어스': ['amongus'],
  '로스트아크': ['로아', 'lostark'],
  '슬레이더스파이어': ['슬더스'],
  '레이튼교수와이상한마을': ['레이튼'],
  '젤다의전설': ['젤다'],
  '몬스터헌터': ['몬헌', 'monsterhunter'],
  '레인보우식스': ['레식', 'rainbowsix'],
  '디아블로': ['디아'],
  '월드오브워크래프트': ['wow', 'warcraft', '워크레프트', '와우'],
  '발로란트': ['발로', 'valorant'],
  '다크소울': ['닥소', 'darksouls'],
  '포르자호라이즌': ['포르자', 'forza'],
  '굶지마': ['돈스타브', 'dontstarve'],
  '스타듀밸리': ['stardewvalley'],
  '니어오토마타': ['Nierautomata'],
  '언더테일': ['undertale', '샌즈', '와샌즈'],
  '동방프로젝트': ['동방'],
  '피어앤헝거': ['fearandhunger'],
  '폴가이즈': ['fallguys'],

  // 🎬 애니메이션 & 만화영화 약칭 & 별칭
  '귀멸의칼날': ['귀칼'],
  '진격의거인': ['진격거'],
  '체인소맨': ['전기톱맨', 'chainsawman'],
  '스파이패밀리': ['스파패'],
  '명탐정코난': ['코난'],
  '짱구는못말려': ['짱구'],
  '디지몬어드벤처': ['디지몬'],
  '센과치히로의행방불명': ['센치'],
  '하울의움직이는성': ['하울'],
  '강철의연금술사': ['강연금'],
  '에반게리온': ['에바'],
  '봇치더록': ['봇치더락'],
  '장송의프리렌': ['프리렌'],
  '달의요정세일러문': ['세일러문'],
  '개구리중사케로로': ['케로로'],
  '카드캡터체리': ['카드캡터사쿠라'],
  '그날본꽃의이름을우린아직모른다': ['아노하나'],
  '이웃집토토로': ['토토로'],
  '네모바지스폰지밥': ['스폰지밥', '스폰지송'],
  '아기공룡둘리': ['둘리'],
  '뽀롱뽀롱뽀로로': ['뽀로로'],
  '시간을달리는소녀': ['시달소'],
  '스즈메의문단속': ['스즈메'],
  '헌터x헌터': ['헌터바이헌터', '헌헌', '헌터헌터'],
  '모노노케히메': ['원령공주'],
  '겨울왕국': ['frozen'],
  '심슨가족': ['심슨']
};

export function isAnswerMatch(userMsg, targetWord, allowAliases = true) {
  const normUser = normalizeAnswer(userMsg);
  const normTarget = normalizeAnswer(targetWord);
  if (!normTarget || !normUser) return false;

  // 1. 단순 일치 또는 포함 (기본 정답)
  if (normUser === normTarget || normUser.includes(normTarget)) {
    return true;
  }

  // 약어 및 동의어가 비활성화된 경우(엄격 모드) 즉시 불일치 판정
  if (!allowAliases) {
    return false;
  }

  // 2. targetWord에 등록된 약칭/동의어 목록 확인
  const aliases = ALIAS_MAP[normTarget];
  if (aliases && aliases.some(alias => normUser === normalizeAnswer(alias) || normUser.includes(normalizeAnswer(alias)))) {
    return true;
  }

  // 3. 반대로 targetWord가 어떤 항목의 약칭/동의어로 등록되어 있는 경우
  for (const [canonical, aliasList] of Object.entries(ALIAS_MAP)) {
    const normList = aliasList.map(normalizeAnswer);
    if (canonical === normTarget || normList.includes(normTarget)) {
      if (normUser === canonical || normList.some(alias => normUser === alias || normUser.includes(alias))) {
        return true;
      }
    }
  }

  // 4. 스마트 부분 일치: 긴 정답(4글자 이상)의 핵심 단어(2글자 이상)를 입력한 경우
  if (normTarget.length >= 4 && normUser.length >= 2 && normTarget.includes(normUser)) {
    return true;
  }

  return false;
}

// 언어별 힌트 포맷팅 함수 (한글 3단계, 영문 2단계)
export function formatWordHint(word, hintLevel) {
  if (!word) return '대기 중';
  if (hintLevel === 0) return `${word.length}글자 힌트 준비 중`;

  const isKor = isKoreanWord(word);

  if (isKor) {
    if (hintLevel === 1) {
      return word.split('').map(c => c === ' ' ? ' ' : '⬜').join(' ');
    }
    if (hintLevel === 2) {
      return getChoseong(word).split('').join(' ');
    }
    if (hintLevel >= 3) {
      const choseong = getChoseong(word);
      const firstChar = word[0];
      const restChoseong = choseong.slice(1);
      return `${firstChar} ${restChoseong.split('').join(' ')}`.trim();
    }
  } else {
    if (hintLevel === 1) {
      return word.split('').map(c => c === ' ' ? '  ' : '_').join(' ');
    }
    if (hintLevel >= 2) {
      const upper = word.toUpperCase();
      return upper.split('').map((c, i) => {
        if (c === ' ') return '  ';
        if (i === 0) return c;
        return '_';
      }).join(' ');
    }
  }

  return `${word.length}글자`;
}
