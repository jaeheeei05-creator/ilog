// AI 보육 일지 생성 및 발달 영역 분석 서비스
const AIService = (() => {
  // 1. 표준보육과정(영아) 및 누리과정(유아) 발달 영역 목록
  const CURRICULUM_AREAS = {
    infant: [
      { id: 'life', name: '기본생활', keywords: ['식사', '수면', '낮잠', '양치', '화장실', '이불', '스스로', '식습관', '정리', '스푼', '포크', '스스로'] },
      { id: 'physical', name: '신체운동', keywords: ['걷기', '뛰기', '잡기', '기어', '대근육', '소근육', '블록', '던지기', '조절', '신체', '움직임', '가위'] },
      { id: 'communication', name: '의사소통', keywords: ['말하다', '듣다', '표현', '이야기', '단어', '옹알이', '발음', '책', '동화', '가리키다', '소리'] },
      { id: 'social', name: '사회관계', keywords: ['친구', '선생님', '또래', '모방', '나누다', '도움', '가족', '놀이', '미소', '인사', '안아'] },
      { id: 'art', name: '예술경험', keywords: ['노래', '악기', '춤', '음률', '그리기', '낙서', '찰흙', '물감', '소리', '박수', '흔들며', '색종이'] },
      { id: 'nature', name: '자연탐구', keywords: ['관찰', '식물', '동물', '날씨', '탐색', '소리', '두드리기', '호기심', '찾기', '도형', '비교', '물건'] }
    ],
    child: [
      { id: 'physical_health', name: '신체운동·건강', keywords: ['달리기', '점프', '대근육', '소근육', '조절', '안전', '건강', '청결', '양치', '위생', '식사', '운동'] },
      { id: 'communication', name: '의사소통', keywords: ['말하기', '듣기', '글자', '책', '이야기', '생각', '의견', '경청', '발표', '토의', '단어', '표현'] },
      { id: 'social', name: '사회관계', keywords: ['친구', '협동', '양보', '약속', '규칙', '또래', '갈등', '배려', '가족', '공동체', '공감', '스스로', '해결'] },
      { id: 'art', name: '예술경험', keywords: ['그림', '만들기', '미술', '음악', '악기', '춤', '노래', '감상', '종이접기', '점토', '극놀이', '창의적'] },
      { id: 'nature', name: '자연탐구', keywords: ['과학', '실험', '관찰', '수', '숫자', '도형', '패턴', '식물', '곤충', '동물', '호기심', '질문', '예측', '비교'] }
    ]
  };

  // 2. 시뮬레이션 모드를 위한 다양한 어휘 구성 요소 (중복 방지용)
  const SIMULATION_VOCAB = {
    intros: [
      '[name]이는 오늘',
      '오늘 [name]이는',
      '일과 시간 동안 [name]이는',
      '차분한 태도로 일과를 시작한 [name]이는',
      '오늘 하루 동안 [name]이는 적극적인 태도로'
    ],
    actions: {
      default: [
        '자유 놀이 시간에 흥미로운 활동을 찾아 집중하는 모습을 보였습니다.',
        '또래 친구들과 긍정적으로 소통하며 다양한 놀이를 즐겼습니다.',
        '선생님의 안내에 따라 차분히 일정을 소화하였습니다.'
      ],
      // 주요 키워드 기반 문장 시뮬레이터
      activityTemplates: [
        {
          keys: ['종이', '그리', '미술', '만들', '찰흙', '물감', '색종이', '접기'],
          sentences: [
            '미술 영역에서 손끝을 세밀하게 움직이며 창작 활동에 깊이 몰두했습니다.',
            '다양한 색상의 도구들을 다채롭게 활용하며 자신만의 개성 넘치는 작품을 구성하였습니다.',
            '창의력을 발휘하여 무언가를 표현하고 완성해 내며 큰 성취감을 느끼는 모습이었습니다.'
          ]
        },
        {
          keys: ['식사', '반찬', '밥', '먹', '식습관'],
          sentences: [
            '편식하지 않고 골고루 음식을 맛보며 즐거운 식사 시간을 가졌습니다.',
            '바른 자세로 앉아 식기도구를 바르게 사용해 스스로 식사하려 노력하는 태도가 돋보였습니다.',
            '식사 시간에 친구들과 조용히 대화를 나누며 감사한 마음으로 골고루 먹었습니다.'
          ]
        },
        {
          keys: ['잠', '수면', '낮잠', '휴식'],
          sentences: [
            '낮잠 시간이 되자 편안하게 호흡하며 안정된 상태로 깊은 잠에 들었습니다.',
            '일과 중 쌓인 피로를 풀기 위해 조용한 음악과 함께 편안한 휴식을 취했습니다.',
            '기분 좋게 잠에서 깨어나 가벼운 몸놀림으로 오후 활동을 맞이하였습니다.'
          ]
        },
        {
          keys: ['친구', '또래', '양보', '나누', '같이', '놀이'],
          sentences: [
            '또래 친구에게 놀잇감을 흔쾌히 양보하고 차례를 지키며 화기애애하게 놀이했습니다.',
            '친구의 이야기를 귀담아듣고 공감의 미소를 지어주는 정서적 배려를 보여주었습니다.',
            '놀이 도중 일어난 작은 갈등 상황에서도 "같이 하자"며 조율하려는 성숙함을 나타냈습니다.'
          ]
        },
        {
          keys: ['달리', '뛰', '바깥', '체육', '운동', '대근육'],
          sentences: [
            '바깥놀이 및 실외 활동에서 활발하게 움직이며 대근육 조절 능력을 마음껏 발휘했습니다.',
            '땀을 흘리며 즐겁게 뛰놀면서 신체 에너지를 긍정적으로 발산하는 모습이었습니다.',
            '안전 규칙을 인지하고 조심하며 친구들과 릴레이 달리기를 적극적으로 즐겼습니다.'
          ]
        },
        {
          keys: ['책', '이야기', '발표', '말하', '설명'],
          sentences: [
            '책장을 스스로 넘기며 그림책 속 이야기에 흥미를 보였고, 책 속 단어를 소리 내어 말해 보았습니다.',
            '자신의 감정과 생각을 또렷한 목소리와 적절한 낱말로 구성해 교사와 친구에게 전했습니다.',
            '친구들 앞에서 부끄러워하지 않고 차분히 자기가 경험한 일을 끝까지 설명해 냈습니다.'
          ]
        },
        {
          keys: ['관찰', '식물', '벌레', '질문', '왜', '도형', '숫자'],
          sentences: [
            '주변 생물과 물건을 돋보기로 요리조리 살피며 지적 호기심을 발휘했습니다.',
            '자연 관찰 활동 중 새롭게 발견한 사실에 대해 "이건 왜 그래요?"라며 교사에게 질문을 던졌습니다.',
            '블록의 크기를 비교하고 순서대로 정렬하는 등 수학적 탐구 활동에 몰입했습니다.'
          ]
        }
      ]
    },
    // 강조 영역별 보충 문장
    highlights: {
      // 영아
      life: [
        '기본 생활 습관 형성이 원만하게 이루어지고 있으며 스스로 해내려는 자조 능력이 발달하고 있습니다.',
        '위생 교육을 잘 이행하며 식사 전후 손을 청결하게 씻는 태도가 모범적입니다.'
      ],
      physical: [
        '소근육 및 손끝 제어력이 향상되어 미세한 조작 놀이도 곧잘 완수해 냅니다.',
        '균형감각과 보행 조절 능력이 좋아져 안전한 움직임을 유연하게 유지하고 있습니다.'
      ],
      communication: [
        '교사의 낱말 표현을 집중해 듣고 이를 직접 따라 하려는 의사소통 태도가 무척 긍정적입니다.',
        '다양한 말소리에 민감하게 반응하고, 자신의 욕구를 단어나 어구로 자연스레 표현합니다.'
      ],
      social: [
        '교사 및 친구들과 애착 및 긍정적 관계를 견고히 쌓고 있어 원내 생활이 밝고 건강합니다.',
        '친구의 표정에 관심을 갖고, 슬퍼하는 또래를 보면 다독여주는 따뜻함을 보입니다.'
      ],
      art: [
        '음악의 비트와 선율 변화에 적극적으로 반응하며 신체 리듬을 흥겹게 타는 모습이 자주 보입니다.',
        '크레파스로 스케치북을 자유롭게 채워 나가며 풍부한 예술적 호기심을 표현했습니다.'
      ],
      nature: [
        '생활 속 사물의 성질과 감촉에 깊은 관심이 있어 손으로 만지고 살피는 일을 좋아합니다.',
        '주변 소리나 움직임의 미묘한 차이를 관찰하고 집중해서 들여다보는 집중력이 뛰어납니다.'
      ],
      // 유아
      physical_health: [
        '규칙적인 신체 움직임을 즐기며 기초 체력과 건강한 면역력을 잘 키워가고 있습니다.',
        '식습관과 청결 규칙의 필요성을 정확히 알고 일상에서 안전하게 행동하려는 조심성이 우수합니다.'
      ],
      // 의사소통, 사회관계, 예술경험, 자연탐구는 영아용과 유사하게 공유 처리
    },
    closings: [
      '앞으로도 [name]이가 이러한 흥미와 발달적 특성을 이어가며 밝게 성장할 수 있도록 지지하겠습니다.',
      '[name]이의 발달 행동을 지속적으로 격려하여 긍정적인 성장을 돕도록 조력하겠습니다.',
      '이러한 적극성을 발판 삼아 더욱 풍성한 교감을 나눌 수 있도록 면밀히 관찰하며 소통하겠습니다.'
    ]
  };

  // 3. 텍스트 키워드 기반 발달 영역 자동 분석기
  const analyzeDevelopmentalAreas = (text, curriculumType) => {
    const areas = CURRICULUM_AREAS[curriculumType] || CURRICULUM_AREAS.child;
    const scores = areas.map(area => {
      let count = 0;
      area.keywords.forEach(keyword => {
        // 단어 빈도 체크 (정규표현식 대신 간단한 split 사용)
        const parts = text.split(keyword);
        count += (parts.length - 1);
      });
      return { id: area.id, name: area.name, score: count };
    });

    // 점수가 높은 순으로 정렬 후 점수가 1점 이상인 것만 필터링 (최대 2개 영역 리턴)
    const activeAreas = scores
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(item => item.name);

    // 키워드가 전혀 잡히지 않았을 경우 기본 영역 설정
    if (activeAreas.length === 0) {
      if (curriculumType === 'infant') {
        return ['기본생활', '사회관계'];
      } else {
        return ['의사소통', '사회관계'];
      }
    }

    return activeAreas.slice(0, 2);
  };

  // 4. 어미(Tone) 변환기
  const applyTone = (text, tone) => {
    // 문장을 구분 (CORS 및 구형 브라우저 lookbehind 미지원 대응을 위해 match 사용)
    const sentences = text.match(/[^.?!]+[.?!]?/g) || [text];
    
    const converted = sentences.map(sentence => {
      let trimmed = sentence.trim();
      if (!trimmed) return '';

      // 마침표 제거 후 보관
      const hasPeriod = trimmed.endsWith('.');
      if (hasPeriod) {
        trimmed = trimmed.slice(0, -1);
      }

      if (tone === 'short') { // 간결체 (~함)
        // 서술어 변형 규칙 (단순 문자열 매칭 기반 최소 동작 보장)
        trimmed = trimmed
          .replace(/보였습니다$/, '보임')
          .replace(/보여주었습니다$/, '보여줌')
          .replace(/하였습니다$/, '함')
          .replace(/했습니다$/, '함')
          .replace(/되었습니다$/, '됨')
          .replace(/가졌습니다$/, '가짐')
          .replace(/돋보였습니다$/, '돋보임')
          .replace(/취했습니다$/, '취함')
          .replace(/놀이했습니다$/, '놀이함')
          .replace(/나타냈습니다$/, '나타냄')
          .replace(/발휘했습니다$/, '발휘함')
          .replace(/즐겼습니다$/, '즐김')
          .replace(/표현했습니다$/, '표현함')
          .replace(/말했습니다$/, '말함')
          .replace(/설명했습니다$/, '설명함')
          .replace(/발휘했습니다$/, '발휘함')
          .replace(/던졌습니다$/, '던짐')
          .replace(/몰입했습니다$/, '몰입함')
          .replace(/이루어지고 있으며$/, '이루어지며')
          .replace(/발달하고 있습니다$/, '발달함')
          .replace(/모범적입니다$/, '모범적임')
          .replace(/향상되어$/, '향상됨')
          .replace(/유지하고 있습니다$/, '유지함')
          .replace(/긍정적입니다$/, '긍정적임')
          .replace(/지지하겠습니다$/, '지지함')
          .replace(/조력하겠습니다$/, '조력함')
          .replace(/소통하겠습니다$/, '소통함');
        
        // 끝에 종결 형태가 아니면 '함' 붙이기
        if (!trimmed.endsWith('임') && !trimmed.endsWith('함') && !trimmed.endsWith('됨') && !trimmed.endsWith('음') && !trimmed.endsWith('기')) {
          trimmed += '함';
        }
      } else if (tone === 'friendly') { // 친근체 (~했어요)
        trimmed = trimmed
          .replace(/보였습니다$/, '보여주었어요')
          .replace(/보여주었습니다$/, '보여주었답니다')
          .replace(/하였습니다$/, '했어요')
          .replace(/했습니다$/, '했답니다')
          .replace(/되었습니다$/, '되었어요')
          .replace(/가졌습니다$/, '가졌어요')
          .replace(/돋보였습니다$/, '돋보였어요')
          .replace(/취했습니다$/, '취했답니다')
          .replace(/놀이했습니다$/, '놀이했어요')
          .replace(/나타냈습니다$/, '나타냈어요')
          .replace(/발휘했습니다$/, '발휘했답니다')
          .replace(/즐겼습니다$/, '즐겼어요')
          .replace(/표현했습니다$/, '표현했답니다')
          .replace(/말했습니다$/, '말했어요')
          .replace(/설명했습니다$/, '설명했어요')
          .replace(/던졌습니다$/, '던지더라고요')
          .replace(/몰입했습니다$/, '몰입했답니다')
          .replace(/모범적입니다$/, '모범적이에요')
          .replace(/발달하고 있습니다$/, '발달하는 중이에요')
          .replace(/유지하고 있습니다$/, '유지하고 있답니다')
          .replace(/긍정적입니다$/, '긍정적이었어요')
          .replace(/지지하겠습니다$/, '지지할게요')
          .replace(/조력하겠습니다$/, '조력하겠어요')
          .replace(/소통하겠습니다$/, '소통하려고 해요');
      } else { // 격식체 (~하였습니다) - 기본형
        // 이미 템플릿과 액션은 격식체이므로 추가 치환 최소화
      }

      return trimmed + '.';
    });

    return converted.filter(s => s !== '.').join(' ');
  };

  // 5. 시뮬레이션 일지 생성기
  const generateSimulationLog = (child, observation, commonObservation, options) => {
    const { tone = 'formal', length = 'medium', selectedAreas = [] } = options;

    // 5-1. 중복 표현 방지를 위한 랜덤 선택 헬퍼
    const getRandomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
    
    // 5-2. 이름 치환 적용
    const replaceName = (template) => template.replace(/\[name\]/g, child.name);

    // 문장 구성 리스트
    let sentenceList = [];

    // [문장 1: 도입]
    const introTemplate = getRandomItem(SIMULATION_VOCAB.intros);
    let introSentence = replaceName(introTemplate);

    // [문장 2: 관찰 내용 반영]
    // 입력된 관찰 텍스트 및 공통 텍스트 통합
    const combinedMemo = `${commonObservation} ${observation} ${child.notes}`.trim();
    let actionSentence = '';

    // 키워드가 템플릿에 매칭되는지 확인
    let matchedTemplate = null;
    for (const t of SIMULATION_VOCAB.actions.activityTemplates) {
      if (t.keys.some(k => combinedMemo.includes(k))) {
        matchedTemplate = t;
        break;
      }
    }

    if (matchedTemplate) {
      actionSentence = getRandomItem(matchedTemplate.sentences);
    } else {
      actionSentence = getRandomItem(SIMULATION_VOCAB.actions.default);
    }

    // 구체성을 위해 입력된 메모의 주요 명사가 있으면 결합 시도
    let customDetail = '';
    if (observation.trim().length > 3) {
      // 10자 이내의 짧은 메모는 직접 삽입 시도
      const cleanObs = observation.replace(/[.?!]$/, '').trim();
      customDetail = `${cleanObs} 행동을 하며`;
      actionSentence = actionSentence.replace(/^[가-힣a-zA-Z\s]+ 영역에서/, `스스로 ${cleanObs} 활동을 시도하며`);
    }

    // 도입문과 동작문 결합
    sentenceList.push(`${introSentence} ${actionSentence}`);

    // [문장 3: 강조할 발달 영역 반영]
    const activeAreas = selectedAreas.length > 0 ? selectedAreas : [child.curriculumType === 'infant' ? '기본생활' : '신체운동·건강'];
    
    activeAreas.forEach(areaName => {
      // 영역 키 검색
      let areaKey = '';
      if (child.curriculumType === 'infant') {
        const areaObj = CURRICULUM_AREAS.infant.find(a => a.name === areaName);
        if (areaObj) areaKey = areaObj.id;
      } else {
        const areaObj = CURRICULUM_AREAS.child.find(a => a.name === areaName);
        if (areaObj) areaKey = areaObj.id;
      }

      // 강조 영역 문장 획득 (유아용에 없는 경우 영아용에서 백업 매핑)
      let highlightTemplates = SIMULATION_VOCAB.highlights[areaKey] || 
                               SIMULATION_VOCAB.highlights[areaKey.replace('_health', '')] ||
                               SIMULATION_VOCAB.highlights['social'];
      
      if (highlightTemplates) {
        sentenceList.push(replaceName(getRandomItem(highlightTemplates)));
      }
    });

    // [문장 4: 맺음말]
    const closingTemplate = getRandomItem(SIMULATION_VOCAB.closings);
    sentenceList.push(replaceName(closingTemplate));

    // 글 길이에 따라 문장 개수 조율
    let finalSentences = [...sentenceList];
    if (length === 'short') {
      // 1~2개 문장으로 압축 (도입+동작문 결합 및 영역 강조 결합)
      finalSentences = [sentenceList[0]];
      if (sentenceList[1]) {
        finalSentences.push(sentenceList[1]);
      }
    } else if (length === 'medium') {
      // 3개 문장
      finalSentences = sentenceList.slice(0, 3);
    } else {
      // 4개 이상 (자세히)
      // 중간 발달 영역 문장을 풍성히 유지
    }

    const fullParagraph = finalSentences.join(' ');
    
    // 최종 문체 변환 적용
    return applyTone(fullParagraph, tone);
  };

  // 6. 외부 LLM API 일지 생성기 (Gemini / OpenAI)
  const generateRealAPILog = async (child, observation, commonObservation, options, settings) => {
    const { tone = 'formal', length = 'medium', selectedAreas = [] } = options;
    const { apiKey, apiType, apiEndpoint, customPrompt } = settings;

    if (!apiKey) {
      throw new Error('API Key가 입력되지 않았습니다. 환경 설정에서 API 키를 등록해 주세요.');
    }

    const toneText = tone === 'short' ? '간결체 (~함/함으로 마침)' : tone === 'friendly' ? '친근하고 다정다감한 구어체 (~했어요/했답니다)' : '격식 있고 정중한 보육 교사 어투 (~하였습니다/했습니다)';
    const lengthText = length === 'short' ? '1~2문장의 아주 간략한 핵심 기록' : length === 'medium' ? '3~4문장의 균형 잡힌 기록' : '5문장 이상의 상세하고 세밀한 기록';

    const curriculumInfo = child.curriculumType === 'infant' 
      ? '영아 표준보육과정(6대 영역: 기본생활, 신체운동, 의사소통, 사회관계, 예술경험, 자연탐구)' 
      : '유아 누리과정(5대 영역: 신체운동·건강, 의사소통, 사회관계, 예술경험, 자연탐구)';

    // 시스템 프롬프트 구성
    const systemPrompt = `당신은 어린이집 보육 교사입니다. 원아 관찰 내용을 기반으로 아동 발달 지식에 부합하는 자연스럽고 전문적인 보육 일지를 한국어로 작성해 주세요. 
반드시 다음 지침을 지키십시오:
1. 제공되는 작성 옵션(문체, 글 길이, 강조 영역)을 철저히 반영하여 작성하세요.
2. 각 원아의 개별 특이사항을 자연스럽게 일지에 녹이되, 아동에 대한 부정적인 묘사는 피하고 긍정적이고 객관적인 발달 성장 관점으로 서술하세요.
3. 동일한 반의 다른 원아들과 문장 구조, 표현, 어휘가 중복되거나 일률적으로 반복되지 않도록 풍부한 다양한 보육 어휘를 사용하십시오.
4. 오직 결과 일지 텍스트(한 문단)만 리턴하세요. 제목이나 서론("안녕하세요", "일지입니다") 등 어떠한 메타텍스트도 출력하지 마십시오.`;

    const userPrompt = `${customPrompt ? `[추가 사용자 지침]\n${customPrompt}\n\n` : ''}[원아 정보]
이름: ${child.name}
생년월일: ${child.birthdate}
소속 반: ${child.className}
과정 구분: ${curriculumInfo}
원아 특이사항: ${child.notes}

[관찰 메모]
- 공통 일과 활동: ${commonObservation || '특별 공통 일과 없음'}
- 이 원아의 개별 행동: ${observation || '개별 특이행동 없음'}

[작성 옵션]
- 원하는 문체: ${toneText}
- 원하는 분량: ${lengthText}
- 특히 강조할 발달 영역: ${selectedAreas.length > 0 ? selectedAreas.join(', ') : '전반적인 균형 발달'}

위 정보를 결합하여 보육 일지를 텍스트 한 문단으로 출력해 주세요.`;

    try {
      if (apiType === 'openai') {
        const endpoint = apiEndpoint || 'https://api.openai.com/v1/chat/completions';
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            temperature: 0.7
          })
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error?.message || `HTTP 에러 ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content.trim();
      } else {
        // Gemini API 호출
        // API Endpoint 기본값 설정
        const baseUrl = apiEndpoint || 'https://generativelanguage.googleapis.com';
        const url = `${baseUrl}/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
              }
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1024
            }
          })
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error?.message || `HTTP 에러 ${response.status}`);
        }

        const data = await response.json();
        return data.candidates[0].content.parts[0].text.trim();
      }
    } catch (error) {
      console.error('Real API Generation Failed:', error);
      throw new Error(`AI 호출 실패: ${error.message}`);
    }
  };

  return {
    // 발달 영역 목록 가져오기
    getCurriculumAreas: (type) => CURRICULUM_AREAS[type] || CURRICULUM_AREAS.child,

    // 일지 단일 생성 (Simulation / Real API 분기)
    generateLog: async (child, observation, commonObservation, options) => {
      const settings = window.AppDB.getSettings();

      if (settings.aiMode === 'api' && settings.apiKey) {
        // 실제 API 활용
        try {
          const logContent = await generateRealAPILog(child, observation, commonObservation, options, settings);
          // 생성된 텍스트 기반 발달 영역 자동 분석
          const analyzedAreas = analyzeDevelopmentalAreas(logContent, child.curriculumType);
          return {
            content: logContent,
            analyzedAreas: analyzedAreas
          };
        } catch (error) {
          console.warn('API 호출 실패로 시뮬레이션 모드로 폴백 작동합니다.', error);
          // 실패 시 시뮬레이션 모드로 폴백하여 사용자가 끊김 없이 사용하게 지원
          const logContent = generateSimulationLog(child, observation, commonObservation, options);
          const analyzedAreas = analyzeDevelopmentalAreas(logContent, child.curriculumType);
          return {
            content: logContent,
            analyzedAreas: analyzedAreas,
            isFallback: true,
            fallbackMessage: error.message
          };
        }
      } else {
        // 시뮬레이터 활용
        // 약간의 인공 딜레이를 주어 생성 애니메이션 효과를 현실감 있게 체감할 수 있도록 함 (200~600ms)
        await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 400));
        
        const logContent = generateSimulationLog(child, observation, commonObservation, options);
        const analyzedAreas = analyzeDevelopmentalAreas(logContent, child.curriculumType);
        
        return {
          content: logContent,
          analyzedAreas: analyzedAreas
        };
      }
    },

    // 텍스트 기반 발달 영역 추출 노출용
    analyzeText: (text, curriculumType) => analyzeDevelopmentalAreas(text, curriculumType)
  };
})();

// 글로벌 객체로 등록
window.AIService = AIService;
