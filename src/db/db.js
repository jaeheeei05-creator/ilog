// 브라우저 LocalStorage 기반 데이터베이스 레이어
const AppDB = (() => {
  const KEYS = {
    CHILDREN: 'carelog_children',
    CLASSES: 'carelog_classes',
    LOGS: 'carelog_logs',
    SETTINGS: 'carelog_settings'
  };

  // 초기 샘플 원아 데이터
  const DEFAULT_CHILDREN = [
    {
      id: 'child_1',
      name: '김민준',
      birthdate: '2024-05-15',
      className: '새싹반',
      curriculumType: 'infant', // 영아 (표준보육과정)
      notes: '낯가림이 조금 있으나 혼자서 블록 쌓기를 좋아함. 숟가락질 연습 중.'
    },
    {
      id: 'child_2',
      name: '이서아',
      birthdate: '2023-11-20',
      className: '새싹반',
      curriculumType: 'infant', // 영아
      notes: '골고루 잘 먹으며 율동 동요가 나오면 신나게 몸을 흔들며 반응함.'
    },
    {
      id: 'child_3',
      name: '박도윤',
      birthdate: '2023-08-05',
      className: '새싹반',
      curriculumType: 'infant', // 영아
      notes: '잠을 잘 때 애착 인형을 찾음. 실외 산책 시 꽃과 나비에 관심이 많음.'
    },
    {
      id: 'child_4',
      name: '최지우',
      birthdate: '2022-04-12',
      className: '햇살반',
      curriculumType: 'child', // 유아 (누리과정)
      notes: '친구들과 잘 어울리며 양보를 잘함. 그리기 시간에 집중력이 매우 높음.'
    },
    {
      id: 'child_5',
      name: '정예준',
      birthdate: '2021-09-30',
      className: '햇살반',
      curriculumType: 'child', // 유아
      notes: '자연 현상에 질문이 많고 호기심이 왕성함. 바깥놀이에서 달리기 활동을 즐김.'
    },
    {
      id: 'child_6',
      name: '한유진',
      birthdate: '2020-02-18',
      className: '햇살반',
      curriculumType: 'child', // 유아
      notes: '자신의 생각을 말로 또렷하게 표현하며, 동생들의 놀이 규칙을 설명해 줌.'
    }
  ];

  const DEFAULT_CLASSES = ['새싹반', '햇살반'];

  const DEFAULT_SETTINGS = {
    aiMode: 'simulation', // 'simulation' 또는 'api'
    apiType: 'gemini',    // 'gemini' 또는 'openai'
    apiKey: '',
    customPrompt: '',
    apiEndpoint: ''
  };

  // Helper: 안전한 JSON 파싱 및 저장
  const getStorage = (key, fallback) => {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      console.error(`LocalStorage Read Error for ${key}:`, e);
      return fallback;
    }
  };

  const setStorage = (key, data) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`LocalStorage Write Error for ${key}:`, e);
    }
  };

  // 초기화 함수
  const init = () => {
    if (!localStorage.getItem(KEYS.CHILDREN)) {
      setStorage(KEYS.CHILDREN, DEFAULT_CHILDREN);
    }
    if (!localStorage.getItem(KEYS.CLASSES)) {
      setStorage(KEYS.CLASSES, DEFAULT_CLASSES);
    }
    if (!localStorage.getItem(KEYS.SETTINGS)) {
      setStorage(KEYS.SETTINGS, DEFAULT_SETTINGS);
    }
    if (!localStorage.getItem(KEYS.LOGS)) {
      setStorage(KEYS.LOGS, []);
    }
  };

  // 데이터 로드 즉시 실행
  init();

  return {
    // 1. 원아(Children) 관리
    getChildren: () => getStorage(KEYS.CHILDREN, []),
    saveChild: (child) => {
      const children = getStorage(KEYS.CHILDREN, []);
      if (child.id) {
        // Edit
        const index = children.findIndex(c => c.id === child.id);
        if (index > -1) {
          children[index] = child;
        }
      } else {
        // Add
        child.id = 'child_' + Date.now();
        children.push(child);
      }
      setStorage(KEYS.CHILDREN, children);
      return child;
    },
    deleteChild: (id) => {
      const children = getStorage(KEYS.CHILDREN, []);
      const filtered = children.filter(c => c.id !== id);
      setStorage(KEYS.CHILDREN, filtered);
      
      // 해당 원아의 일지도 같이 지울지 여부는 정책에 따르나, 여기서는 일단 원아 정보만 삭제
      return true;
    },

    // 2. 반(Classes) 관리
    getClasses: () => getStorage(KEYS.CLASSES, []),
    addClass: (className) => {
      const classes = getStorage(KEYS.CLASSES, []);
      if (className && !classes.includes(className)) {
        classes.push(className);
        setStorage(KEYS.CLASSES, classes);
      }
      return classes;
    },
    deleteClass: (className) => {
      const classes = getStorage(KEYS.CLASSES, []);
      const filtered = classes.filter(c => c !== className);
      setStorage(KEYS.CLASSES, filtered);
      return filtered;
    },

    // 3. 보육 일지(Logs) 관리
    getLogs: () => getStorage(KEYS.LOGS, []),
    saveLog: (log) => {
      const logs = getStorage(KEYS.LOGS, []);
      if (log.id) {
        // Edit
        const index = logs.findIndex(l => l.id === log.id);
        if (index > -1) {
          logs[index] = { ...logs[index], ...log, timestamp: Date.now() };
        }
      } else {
        // Add
        log.id = 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
        log.timestamp = Date.now();
        logs.push(log);
      }
      setStorage(KEYS.LOGS, logs);
      return log;
    },
    saveLogsBatch: (newLogs) => {
      const logs = getStorage(KEYS.LOGS, []);
      newLogs.forEach(log => {
        if (log.id) {
          const index = logs.findIndex(l => l.id === log.id);
          if (index > -1) {
            logs[index] = { ...logs[index], ...log, timestamp: Date.now() };
          }
        } else {
          log.id = 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
          log.timestamp = Date.now();
          logs.push(log);
        }
      });
      setStorage(KEYS.LOGS, logs);
      return newLogs;
    },
    deleteLog: (id) => {
      const logs = getStorage(KEYS.LOGS, []);
      const filtered = logs.filter(l => l.id !== id);
      setStorage(KEYS.LOGS, filtered);
      return true;
    },

    // 4. 환경 설정(Settings) 관리
    getSettings: () => getStorage(KEYS.SETTINGS, DEFAULT_SETTINGS),
    saveSettings: (settings) => {
      const current = getStorage(KEYS.SETTINGS, DEFAULT_SETTINGS);
      const updated = { ...current, ...settings };
      setStorage(KEYS.SETTINGS, updated);
      return updated;
    },

    // 5. 전체 데이터 초기화 및 팩토리 리셋
    resetAllData: () => {
      localStorage.removeItem(KEYS.CHILDREN);
      localStorage.removeItem(KEYS.CLASSES);
      localStorage.removeItem(KEYS.SETTINGS);
      localStorage.removeItem(KEYS.LOGS);
      init();
      return true;
    }
  };
})();

// 글로벌 객체로 등록
window.AppDB = AppDB;
