// 공통 사이드바 레이아웃 컴포넌트
const Layout = ({ currentTab, setCurrentTab, darkMode, toggleDarkMode, children }) => {
  const menuItems = [
    { id: 'dashboard', label: '오늘의 일지 작성', icon: 'edit-3' },
    { id: 'children', label: '원아 관리', icon: 'users' },
    { id: 'history', label: '이전 일지 조회', icon: 'calendar' },
    { id: 'settings', label: '환경 설정', icon: 'settings' }
  ];

  return h('div', { className: 'app-container' },
    // 1. 사이드바
    h('aside', { className: 'sidebar' },
      // 사이드바 헤더 (브랜드 로고)
      h('div', { className: 'sidebar-brand' },
        h('div', { className: 'sidebar-logo' }, 
          h('i', { 'data-lucide': 'baby' })
        ),
        h('div', { className: 'sidebar-title' },
          h('div', null, '아이일지'),
          h('div', { style: { fontSize: '11px', fontWeight: 'normal', opacity: 0.8 } }, '보육 일지 도우미')
        )
      ),

      // 메뉴 리스트
      h('ul', { className: 'sidebar-menu' },
        menuItems.map(item => 
          h('li', { key: item.id },
            h('a', {
              className: `menu-item ${currentTab === item.id ? 'active' : ''}`,
              onClick: () => setCurrentTab(item.id)
            },
              h('i', { 'data-lucide': item.icon }),
              h('span', null, item.label)
            )
          )
        )
      ),

      // 사이드바 하단 (테마 토글 및 버전)
      h('div', { className: 'sidebar-footer' },
        h('span', { style: { fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 'bold' } }, 
          darkMode ? '어두운 모드' : '밝은 모드'
        ),
        h('button', { 
          className: 'theme-toggle', 
          onClick: toggleDarkMode,
          title: '테마 전환'
        },
          h('div', { className: 'theme-toggle-knob' },
            darkMode ? h('i', { 'data-lucide': 'moon', style: { width: '12px', height: '12px' } }) 
                     : h('i', { 'data-lucide': 'sun', style: { width: '12px', height: '12px' } })
          )
        )
      )
    ),

    // 2. 메인 콘텐츠 뷰포트
    h('main', { className: 'main-content' }, 
      children
    )
  );
};

// 글로벌 객체로 등록
window.Layout = Layout;
