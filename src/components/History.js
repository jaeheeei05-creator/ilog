// 이전 일지 조회 및 통계 분석 컴포넌트
const History = ({ children, classes }) => {
  const [logs, setLogs] = React.useState([]);
  const [selectedClass, setSelectedClass] = React.useState('전체');
  const [selectedChildId, setSelectedChildId] = React.useState('all');
  const [searchDate, setSearchDate] = React.useState(''); // YYYY-MM-DD
  
  // 편집 중인 일지 ID 및 임시 콘텐츠
  const [editingLogId, setEditingLogId] = React.useState(null);
  const [editingContent, setEditingContent] = React.useState('');

  // 1. 일지 목록 리로드
  const refreshLogs = () => {
    setLogs(window.AppDB.getLogs());
  };

  React.useEffect(() => {
    refreshLogs();
  }, []);

  // 2. 클래스 변경 시 원아 필터 연동
  const classFilteredChildren = React.useMemo(() => {
    if (selectedClass === '전체') return children;
    return children.filter(c => c.className === selectedClass);
  }, [children, selectedClass]);

  // 반이 바뀌면 선택된 원아 'all'로 초기화
  React.useEffect(() => {
    setSelectedChildId('all');
  }, [selectedClass]);

  // 3. 최종 필터링된 일지 리스트
  const filteredLogs = React.useMemo(() => {
    // 최신 작성 순 정렬
    const sorted = [...logs].sort((a, b) => b.timestamp - a.timestamp);
    
    return sorted.filter(log => {
      // 3-1. 반 필터
      if (selectedClass !== '전체' && log.className !== selectedClass) return false;
      
      // 3-2. 원아 필터
      if (selectedChildId !== 'all' && log.childId !== selectedChildId) return false;
      
      // 3-3. 날짜 필터
      if (searchDate && log.date !== searchDate) return false;
      
      return true;
    });
  }, [logs, selectedClass, selectedChildId, searchDate]);

  // 4. 특정 원아 선택 시 누적 발달 데이터 통계 계산
  const developmentStats = React.useMemo(() => {
    if (selectedChildId === 'all') return null;
    
    const targetChild = children.find(c => c.id === selectedChildId);
    if (!targetChild) return null;

    const childLogs = logs.filter(log => log.childId === selectedChildId);
    const curriculumType = targetChild.curriculumType || 'child';
    const areas = window.AIService.getCurriculumAreas(curriculumType);

    // 각 발달 영역 출현 빈도 카운팅
    const counts = {};
    areas.forEach(a => {
      counts[a.name] = 0;
    });

    childLogs.forEach(log => {
      if (Array.isArray(log.selectedAreas)) {
        log.selectedAreas.forEach(areaName => {
          if (areaName in counts) {
            counts[areaName] += 1;
          }
        });
      }
    });

    const totalLogs = childLogs.length;

    return {
      totalLogs,
      childName: targetChild.name,
      curriculumTypeText: curriculumType === 'infant' ? '영아 표준보육과정(6대 영역)' : '유아 누리과정(5대 영역)',
      chartData: areas.map(a => {
        const count = counts[a.name] || 0;
        const percentage = totalLogs > 0 ? Math.round((count / totalLogs) * 100) : 0;
        return {
          id: a.id,
          name: a.name,
          count,
          percentage
        };
      })
    };
  }, [logs, selectedChildId, children]);

  // 5. 이전 일지 수정 시작
  const handleStartEdit = (log) => {
    setEditingLogId(log.id);
    setEditingContent(log.content);
  };

  // 6. 이전 일지 수정 저장
  const handleSaveEdit = (logId) => {
    if (!editingContent.trim()) {
      alert('일지 내용을 입력해 주세요.');
      return;
    }

    // 텍스트가 수정되었으므로 발달 영역 분석을 다시 가동할지 여부는
    // 수동 변경을 위해 그냥 이전 영역을 유지하되, 필요 시 자동 재채점
    const currentLog = logs.find(l => l.id === logId);
    if (currentLog) {
      const updatedLog = {
        ...currentLog,
        content: editingContent
      };
      
      // 자동 재분석
      updatedLog.selectedAreas = window.AIService.analyzeText(editingContent, currentLog.curriculumType);

      window.AppDB.saveLog(updatedLog);
      refreshLogs();
      setEditingLogId(null);
      alert('보육 일지가 성공적으로 수정되었습니다.');
    }
  };

  // 7. 일지 삭제
  const handleDeleteLog = (logId) => {
    if (window.confirm('정말로 이 보육 일지를 삭제하시겠습니까? 삭제된 기록은 복구할 수 없습니다.')) {
      window.AppDB.deleteLog(logId);
      refreshLogs();
      alert('보육 일지가 삭제되었습니다.');
    }
  };

  // 8. 클립보드 복사
  const handleCopyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('일지 텍스트가 클립보드에 복사되었습니다.');
    });
  };

  // 9. 개별 다운로드
  const handleDownloadTxt = (log) => {
    const element = document.createElement("a");
    const file = new Blob([log.content], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `${log.date}_보육일지_${log.childName}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // 10. 아이콘 동적 재생성 트리거 (Lucide)
  React.useEffect(() => {
    if (window.lucide) {
      try {
        window.lucide.createIcons();
      } catch (e) {
        console.warn('Lucide icon creation failed in History:', e);
      }
    }
  }, [logs, selectedClass, selectedChildId, searchDate, editingLogId]);

  return h('div', null,
    // 헤더 영역
    h('div', { className: 'content-header' },
      h('div', { className: 'header-title-container' },
        h('h2', { className: 'content-title' },
          h('i', { 'data-lucide': 'calendar' }),
          '이전 일지 조회'
        ),
        h('p', { className: 'content-subtitle' }, '작성하여 보관 중인 원아 보육 일지를 검색 및 수정하고 발달 통계를 분석합니다.')
      )
    ),

    h('div', { className: 'history-layout-grid' },
      // 왼쪽 영역: 필터링 및 통계 시각화
      h('div', { className: 'history-sidebar-filters' },
        
        // 필터 패널
        h('div', { className: 'card' },
          h('h3', { style: { marginBottom: '16px', fontSize: '16px' } }, '조회 필터 설정'),
          
          // 반 필터
          h('div', { className: 'form-group' },
            h('label', { className: 'form-label' }, '소속 반'),
            h('select', {
              className: 'form-select',
              value: selectedClass,
              onChange: (e) => setSelectedClass(e.target.value)
            },
              h('option', { value: '전체' }, '전체 반'),
              classes.map(cls => h('option', { key: cls, value: cls }, cls))
            )
          ),

          // 원아 필터
          h('div', { className: 'form-group' },
            h('label', { className: 'form-label' }, '원아 지정'),
            h('select', {
              className: 'form-select',
              value: selectedChildId,
              onChange: (e) => setSelectedChildId(e.target.value)
            },
              h('option', { value: 'all' }, '전체 원아 보기'),
              classFilteredChildren.map(c => h('option', { key: c.id, value: c.id }, c.name))
            )
          ),

          // 날짜 필터
          h('div', { className: 'form-group' },
            h('label', { className: 'form-label' }, '날짜 지정'),
            h('input', {
              type: 'date',
              className: 'form-input',
              value: searchDate,
              onChange: (e) => setSearchDate(e.target.value)
            }),
            searchDate && h('button', {
              type: 'button',
              className: 'btn btn-secondary mt-20',
              style: { padding: '4px 8px', fontSize: '11px' },
              onClick: () => setSearchDate('')
            }, '날짜 필터 초기화')
          )
        ),

        // 특정 아동 통계 분석 차트 (아동이 선택된 경우만 노출)
        developmentStats && h('div', { className: 'card' },
          h('h3', { style: { marginBottom: '8px', fontSize: '15px', color: 'var(--primary-dark)' } }, 
            `📊 ${developmentStats.childName} 발달 누적 분석`
          ),
          h('div', { style: { fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '16px' } }, 
            developmentStats.curriculumTypeText
          ),
          h('div', { style: { fontSize: '13px', fontWeight: 'bold', marginBottom: '12px' } }, 
            `총 일지 기록 횟수: ${developmentStats.totalLogs}회`
          ),
          
          h('div', { className: 'stats-container' },
            developmentStats.chartData.map(stat => 
              h('div', { key: stat.id, className: 'stats-bar-row' },
                h('div', { className: 'stats-bar-label' },
                  h('span', null, stat.name),
                  h('span', { style: { color: 'var(--text-secondary)' } }, `${stat.count}회 (${stat.percentage}%)`)
                ),
                h('div', { className: 'stats-bar-track' },
                  h('div', { 
                    className: 'stats-bar-fill',
                    style: { 
                      width: `${stat.percentage}%`,
                      backgroundColor: `var(--tag-${stat.id || 'social'}-text)`
                    }
                  })
                )
              )
            )
          ),
          h('div', { style: { fontSize: '11px', color: 'var(--text-secondary)', marginTop: '20px', lineHeight: '1.4' } },
            '※ 위 통계는 보육 일지 생성 시 교사가 선택하거나 AI가 텍스트 내용을 근거로 자동 추출한 발달 분석 횟수의 누적 그래프입니다.'
          )
        )
      ),

      // 오른쪽 영역: 일지 리스트 출력
      h('div', null,
        filteredLogs.length === 0 ?
          h('div', { className: 'card empty-state-view', style: { minHeight: '350px' } },
            h('i', { 'data-lucide': 'calendar-x', className: 'empty-state-icon' }),
            h('p', { className: 'empty-state-text' }, '조회 조건에 맞는 보육 일지가 없습니다.'),
            h('p', { style: { fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center' } }, 
              '필터를 조율하거나 [오늘의 일지 작성] 탭으로 가서 새로운 보육 일지를 생성해 보세요.'
            )
          ) :
          h('div', { className: 'history-card-list' },
            filteredLogs.map(log => {
              const isEditing = editingLogId === log.id;
              // 표준/누리에 맞게 매핑할 발달 영역 뱃지 색상을 찾기 위한 더미 분석 정보
              const targetChild = children.find(c => c.id === log.childId);
              const curriculumType = targetChild ? targetChild.curriculumType : 'child';
              const areas = window.AIService.getCurriculumAreas(curriculumType);

              return h('div', { key: log.id, className: 'card history-card' },
                
                // 카드 상단 헤더
                h('div', { className: 'history-card-header' },
                  h('div', { className: 'history-card-child-info' },
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                      h('span', { style: { fontWeight: '700', fontSize: '17px' } }, log.childName),
                      h('span', { style: { fontSize: '12px', color: 'var(--text-secondary)' } }, log.className)
                    ),
                    h('span', { className: 'history-card-date' }, 
                      `작성 날짜: ${log.date}`
                    )
                  ),
                  
                  // 액션 버튼
                  !isEditing ? 
                    h('div', { className: 'gap-8' },
                      h('button', { 
                        className: 'action-icon-btn', 
                        title: '텍스트 복사',
                        onClick: () => handleCopyToClipboard(log.content)
                      }, h('i', { 'data-lucide': 'copy', style: { width: '14px', height: '14px' } })),
                      h('button', { 
                        className: 'action-icon-btn', 
                        title: '다운로드',
                        onClick: () => handleDownloadTxt(log)
                      }, h('i', { 'data-lucide': 'download', style: { width: '14px', height: '14px' } })),
                      h('button', { 
                        className: 'action-icon-btn', 
                        title: '수정',
                        onClick: () => handleStartEdit(log)
                      }, h('i', { 'data-lucide': 'edit', style: { width: '14px', height: '14px' } })),
                      h('button', { 
                        className: 'action-icon-btn', 
                        title: '삭제',
                        style: { color: 'var(--danger)', borderColor: 'var(--danger-light)' },
                        onClick: () => handleDeleteLog(log.id)
                      }, h('i', { 'data-lucide': 'trash-2', style: { width: '14px', height: '14px' } }))
                    ) : 
                    h('div')
                ),

                // 관찰 메모 요약 아코디언/이탤릭 표기
                h('div', { style: { fontSize: '12px', color: 'var(--text-secondary)', padding: '6px 12px', backgroundColor: 'var(--bg-color)', borderRadius: '6px', marginBottom: '12px' } },
                  h('strong', null, '기초 관찰 메모: '),
                  h('span', null, log.observation || '공통 활동 및 특이 메모 없음')
                ),

                // 일지 텍스트 출력 또는 에디터
                isEditing ?
                  h('div', null,
                    h('textarea', {
                      className: 'form-textarea',
                      style: { width: '100%', minHeight: '120px', lineHeight: '1.6', fontSize: '14px' },
                      value: editingContent,
                      onChange: (e) => setEditingContent(e.target.value)
                    }),
                    h('div', { className: 'gap-8 mt-12', style: { display: 'flex', justifyContent: 'flex-end' } },
                      h('button', { className: 'btn btn-secondary', onClick: () => setEditingLogId(null) }, '취소'),
                      h('button', { className: 'btn btn-primary', onClick: () => handleSaveEdit(log.id) }, '저장')
                    )
                  ) :
                  h('div', { className: 'history-card-content' }, log.content),

                // 영역 뱃지 row
                h('div', { className: 'analyzed-areas-tag-row' },
                  h('span', { className: 'analysis-label-text' }, '발달 태그:'),
                  Array.isArray(log.selectedAreas) && log.selectedAreas.map(areaName => {
                    const areaObj = areas.find(a => a.name === areaName);
                    const areaId = areaObj ? areaObj.id : 'social';
                    
                    return h('span', {
                      key: areaName,
                      className: 'badge',
                      style: {
                        backgroundColor: `var(--tag-${areaId})`,
                        color: `var(--tag-${areaId}-text)`,
                        fontSize: '11px',
                        padding: '2px 10px'
                      }
                    }, areaName);
                  })
                )

              );
            })
          )
      )
    )
  );
};

// 글로벌 객체로 등록
window.History = History;
