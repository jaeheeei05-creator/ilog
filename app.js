// 메인 애플리케이션 진입점 및 전역 상태 관리
const App = () => {
  const [currentTab, setCurrentTab] = React.useState('dashboard'); // 'dashboard', 'children', 'history', 'settings'
  const [darkMode, setDarkMode] = React.useState(false);
  
  // 데이터 공유 상태
  const [children, setChildren] = React.useState([]);
  const [classes, setClasses] = React.useState([]);
  const [settings, setSettings] = React.useState({});

  // 1. 데이터 리로드 헬퍼
  const refreshChildren = () => setChildren(window.AppDB.getChildren());
  const refreshClasses = () => setClasses(window.AppDB.getClasses());
  const refreshSettings = () => setSettings(window.AppDB.getSettings());

  // 2. 초기 로드 및 다크모드 동기화
  React.useEffect(() => {
    refreshChildren();
    refreshClasses();
    refreshSettings();

    // 다크모드 초기 세팅
    const isDark = localStorage.getItem('carelog_darkmode') === 'true';
    setDarkMode(isDark);
    if (isDark) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, []);

  // 3. 다크모드 토글
  const toggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    localStorage.setItem('carelog_darkmode', String(nextDark));
    if (nextDark) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  };

  // 4. 화면 변경 시 Lucide 아이콘 재생성
  React.useEffect(() => {
    if (window.lucide) {
      try {
        window.lucide.createIcons();
      } catch (e) {
        console.warn('Lucide icon creation failed:', e);
      }
    }
  }, [currentTab, children]);

  // 5. 탭에 따른 컴포넌트 분기 렌더링
  const renderTabContent = () => {
    switch (currentTab) {
      case 'dashboard':
        return h(window.Dashboard, { 
          children, 
          classes, 
          settings, 
          onLogSaved: () => {} 
        });
      case 'children':
        return h(window.Children, { 
          children, 
          classes, 
          onDataChanged: () => {
            refreshChildren();
            refreshClasses();
          } 
        });
      case 'history':
        return h(window.History, { 
          children, 
          classes 
        });
      case 'settings':
        return h(window.Settings, { 
          settings, 
          onSettingsChanged: refreshSettings,
          onResetAll: () => {
            refreshChildren();
            refreshClasses();
            refreshSettings();
            setCurrentTab('dashboard');
          }
        });
      default:
        return h('div', null, '화면을 찾을 수 없습니다.');
    }
  };

  // 6. 사이드바 레이아웃으로 감싸 렌더링
  return h(window.Layout, {
    currentTab,
    setCurrentTab,
    darkMode,
    toggleDarkMode,
    children: renderTabContent()
  });
};

// React 18 Root 생성 및 렌더링
const container = document.getElementById('root');
const root = ReactDOM.createRoot(container);
root.render(h(App));
