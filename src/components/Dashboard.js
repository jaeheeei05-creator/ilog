// 보육 일지 작성 대시보드 컴포넌트
const Dashboard = ({ children, classes, settings }) => {
  const [step, setStep] = React.useState(1); // 1: 원아 선택, 2: 관찰 입력, 3: 옵션 설정, 4: 생성 및 검토
  const [selectedClass, setSelectedClass] = React.useState('전체');
  const [selectedChildIds, setSelectedChildIds] = React.useState([]);
  
  // 날짜 설정 (기본값 오늘)
  const [logDate, setLogDate] = React.useState(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });

  // 관찰 내용 메모 상태
  const [commonObservation, setCommonObservation] = React.useState('');
  const [individualObservations, setIndividualObservations] = React.useState({});

  // 일괄 옵션 설정 상태
  const [batchOptions, setBatchOptions] = React.useState({
    tone: 'formal',     // formal, friendly, short
    length: 'medium',   // short, medium, long
    selectedAreas: []   // 강조할 영역
  });

  // 개별 옵션 설정 상태 (원아별로 다르게 가질 수 있음)
  const [individualOptions, setIndividualOptions] = React.useState({});

  // AI 생성 결과 상태
  const [generatedLogs, setGeneratedLogs] = React.useState([]);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [generationProgress, setGenerationProgress] = React.useState({}); // childId -> 'waiting' | 'generating' | 'completed' | 'failed'
  
  // 자동 저장 안내 상태
  const [saveStatus, setSaveStatus] = React.useState({}); // childId -> '임시저장됨'

  // 반 변경 시 원아 선택 초기화 방지 및 필터링
  const filteredChildren = React.useMemo(() => {
    if (selectedClass === '전체') return children;
    return children.filter(c => c.className === selectedClass);
  }, [children, selectedClass]);

  // 1. 원아 선택 처리 (체크박스 토글)
  const toggleChildSelect = (childId) => {
    setSelectedChildIds(prev => 
      prev.includes(childId) ? prev.filter(id => id !== childId) : [...prev, childId]
    );
  };

  // 2. 현재 필터링된 모든 원아 전체 선택 / 해제
  const toggleSelectAll = () => {
    const filteredIds = filteredChildren.map(c => c.id);
    const allSelected = filteredIds.every(id => selectedChildIds.includes(id));

    if (allSelected) {
      // 현재 필터된 아이들을 선택 해제
      setSelectedChildIds(prev => prev.filter(id => !filteredIds.includes(id)));
    } else {
      // 현재 필터된 아이들 추가
      setSelectedChildIds(prev => {
        const union = new Set([...prev, ...filteredIds]);
        return Array.from(union);
      });
    }
  };

  // 3. 스텝 이동 전 유효성 검사
  const nextStep = () => {
    if (step === 1 && selectedChildIds.length === 0) {
      alert('보육 일지를 작성할 원아를 한 명 이상 선택해 주세요.');
      return;
    }
    if (step === 2 && !commonObservation.trim() && selectedChildIds.some(id => !individualObservations[id]?.trim())) {
      if (!window.confirm('공통 관찰 내용과 일부 원아의 개별 내용이 비어있습니다. 이대로 진행하시겠습니까?')) {
        return;
      }
    }
    
    // 스텝 3 진입 시 개별 원아의 기본 옵션 초기화
    if (step === 2) {
      const initialIndiv = {};
      selectedChildIds.forEach(id => {
        initialIndiv[id] = individualOptions[id] || {
          tone: batchOptions.tone,
          length: batchOptions.length,
          selectedAreas: [...batchOptions.selectedAreas]
        };
      });
      setIndividualOptions(initialIndiv);
    }

    setStep(prev => prev + 1);
  };

  const prevStep = () => {
    setStep(prev => prev - 1);
  };

  // 4. 개별 옵션 핸들러
  const handleIndividualOptionChange = (childId, field, value) => {
    setIndividualOptions(prev => ({
      ...prev,
      [childId]: {
        ...prev[childId],
        [field]: value
      }
    }));
  };

  // 일괄 옵션 변경 시 개별 원아 옵션에 일괄 동기화
  const handleBatchOptionChange = (field, value) => {
    setBatchOptions(prev => {
      const updated = { ...prev, [field]: value };
      
      // 개별 원아 옵션도 일괄 업데이트
      const updatedIndiv = {};
      selectedChildIds.forEach(id => {
        updatedIndiv[id] = {
          ...individualOptions[id],
          [field]: field === 'selectedAreas' ? [...value] : value
        };
      });
      setIndividualOptions(updatedIndiv);
      
      return updated;
    });
  };

  // 5. AI 일지 생성 프로세스 (Batch)
  const handleGenerateLogs = async () => {
    setIsGenerating(true);
    setStep(4);
    
    // 초기 진행 상태값 세팅
    const initialProgress = {};
    selectedChildIds.forEach(id => {
      initialProgress[id] = 'waiting';
    });
    setGenerationProgress(initialProgress);

    const results = [];

    // 한 명씩 차례대로 AI 일지 생성 수행
    for (const childId of selectedChildIds) {
      const child = children.find(c => c.id === childId);
      if (!child) continue;

      setGenerationProgress(prev => ({ ...prev, [childId]: 'generating' }));
      
      const indivObs = individualObservations[childId] || '';
      const opts = individualOptions[childId] || batchOptions;

      try {
        const response = await window.AIService.generateLog(child, indivObs, commonObservation, opts);
        
        results.push({
          childId: child.id,
          childName: child.name,
          className: child.className,
          curriculumType: child.curriculumType,
          content: response.content,
          analyzedAreas: response.analyzedAreas,
          isSaved: false,
          isFallback: response.isFallback || false,
          fallbackMessage: response.fallbackMessage || '',
          tone: opts.tone,
          length: opts.length,
          observationMemo: `${commonObservation}\n${indivObs}`.trim()
        });

        setGenerationProgress(prev => ({ ...prev, [childId]: 'completed' }));
      } catch (err) {
        console.error(err);
        setGenerationProgress(prev => ({ ...prev, [childId]: 'failed' }));
        results.push({
          childId: child.id,
          childName: child.name,
          className: child.className,
          curriculumType: child.curriculumType,
          content: `${child.name} 원아의 보육 일지 생성에 실패했습니다. (${err.message})`,
          analyzedAreas: [],
          isSaved: false,
          isError: true,
          tone: opts.tone,
          length: opts.length,
          observationMemo: `${commonObservation}\n${indivObs}`.trim()
        });
      }
    }

    setGeneratedLogs(results);
    setIsGenerating(false);
  };

  // 6. 생성된 일지 실시간 편집 (Auto-save 시뮬레이션용 상태 업데이트)
  const handleLogTextChange = (childId, newText) => {
    setGeneratedLogs(prev => prev.map(log => 
      log.childId === childId ? { ...log, content: newText, isSaved: false } : log
    ));

    // 타이핑 감지하여 '임시저장됨' 상태 갱신
    setSaveStatus(prev => ({ ...prev, [childId]: '수정됨 (미저장)' }));
  };

  // 7. 발달 영역 태그 클릭 수정
  const handleToggleAreaTag = (childId, areaName) => {
    setGeneratedLogs(prev => prev.map(log => {
      if (log.childId === childId) {
        const isExist = log.analyzedAreas.includes(areaName);
        const updated = isExist 
          ? log.analyzedAreas.filter(a => a !== areaName)
          : [...log.analyzedAreas, areaName];
        return { ...log, analyzedAreas: updated };
      }
      return log;
    }));
  };

  // 8. 개별 복사
  const handleCopyToClipboard = (text, childId) => {
    navigator.clipboard.writeText(text).then(() => {
      setSaveStatus(prev => ({ ...prev, [childId]: '클립보드 복사됨!' }));
      setTimeout(() => {
        setSaveStatus(prev => ({ ...prev, [childId]: '수정됨 (미저장)' }));
      }, 2000);
    });
  };

  // 9. 개별 다운로드
  const handleDownloadTxt = (childName, content) => {
    const element = document.createElement("a");
    const file = new Blob([content], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `${logDate}_보육일지_${childName}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // 10. 배치 최종 DB 저장
  const handleFinalSaveAll = () => {
    const logsToSave = generatedLogs.map(log => ({
      childId: log.childId,
      childName: log.childName,
      className: log.className,
      date: logDate,
      observation: log.observationMemo,
      content: log.content,
      selectedAreas: log.analyzedAreas,
      curriculumType: log.curriculumType,
      tone: log.tone,
      length: log.length
    }));

    window.AppDB.saveLogsBatch(logsToSave);
    
    // 저장 완료 상태 업데이트
    setGeneratedLogs(prev => prev.map(log => ({ ...log, isSaved: true })));
    alert('모든 보육 일지가 성공적으로 데이터베이스(LocalStorage)에 최종 저장되었습니다!\n[이전 일지 조회] 탭에서 확인하실 수 있습니다.');
    
    // 리셋하고 첫 스텝으로
    setSelectedChildIds([]);
    setCommonObservation('');
    setIndividualObservations({});
    setStep(1);
  };

  // 11. 아이콘 동적 재생성 트리거 (Lucide)
  React.useEffect(() => {
    if (window.lucide) {
      try {
        window.lucide.createIcons();
      } catch (e) {
        console.warn('Lucide icon creation failed in Dashboard:', e);
      }
    }
  }, [step, isGenerating, selectedClass, selectedChildIds]);

  return h('div', null,
    // 스텝 표시 바
    h('div', { className: 'step-bar' },
      [
        { val: 1, label: '원아 선택' },
        { val: 2, label: '관찰 기록 입력' },
        { val: 3, label: 'AI 옵션 설계' },
        { val: 4, label: '일지 생성 및 검토' }
      ].map(s => 
        h('div', { 
          key: s.val,
          className: `step-item ${step === s.val ? 'active' : ''} ${step > s.val ? 'completed' : ''}` 
        },
          h('div', { className: 'step-icon' }, s.val),
          h('div', { className: 'step-text' }, s.label)
        )
      )
    ),

    // 콘텐츠 구역
    h('div', { className: 'step-container' },
      
      /* ==================== 스텝 1: 원아 선택 ==================== */
      step === 1 && h('div', { className: 'card' },
        h('div', { className: 'flex-row-center-between', style: { marginBottom: '20px' } },
          h('h3', null, '일지를 작성할 원아들을 선택하세요'),
          h('div', { className: 'gap-12' },
            h('select', {
              className: 'form-select',
              value: selectedClass,
              onChange: (e) => setSelectedClass(e.target.value),
              style: { padding: '8px 12px' }
            },
              h('option', { value: '전체' }, '반 전체보기'),
              classes.map(cls => h('option', { key: cls, value: cls }, cls))
            ),
            h('button', { className: 'btn btn-secondary', onClick: toggleSelectAll, style: { padding: '8px 16px' } },
              '선택 반 일괄 토글'
            )
          )
        ),

        // 원아 다중 선택 체크박스 그리드
        h('div', { className: 'dashboard-child-picker' },
          filteredChildren.map(child => {
            const isSelected = selectedChildIds.includes(child.id);
            return h('div', {
              key: child.id,
              className: `child-select-card ${isSelected ? 'selected' : ''}`,
              onClick: () => toggleChildSelect(child.id)
            },
              h('div', { className: 'child-checkbox' },
                isSelected && h('i', { 'data-lucide': 'check' })
              ),
              h('div', { className: 'child-select-info' },
                h('span', { className: 'child-select-name' }, child.name),
                h('span', { className: 'child-select-class' }, `${child.className} · ${child.curriculumType === 'infant' ? '영아' : '유아'}`)
              )
            );
          })
        ),

        // 네비게이션 버튼
        h('div', { className: 'flex-row-center-between mt-32', style: { borderTop: '1px solid var(--border-color)', paddingTop: '20px' } },
          h('span', { style: { fontSize: '13px', color: 'var(--text-secondary)' } },
            `선택된 아동: `,
            h('strong', { style: { color: 'var(--primary-dark)' } }, `${selectedChildIds.length}명`)
          ),
          h('button', { className: 'btn btn-primary', onClick: nextStep },
            '다음 단계로',
            h('i', { 'data-lucide': 'arrow-right' })
          )
        )
      ),

      /* ==================== 스텝 2: 관찰 입력 ==================== */
      step === 2 && h('div', { className: 'dashboard-observation-editor' },
        // 날짜 및 공통 일과 입력
        h('div', { className: 'card common-memo-box' },
          h('div', { className: 'flex-row-center-between', style: { marginBottom: '16px' } },
            h('h3', { style: { color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' } },
              h('i', { 'data-lucide': 'calendar' }),
              '일지 작성 기준 날짜 및 공통 관찰'
            ),
            h('input', {
              type: 'date',
              className: 'form-input',
              value: logDate,
              onChange: (e) => setLogDate(e.target.value),
              style: { width: '160px', padding: '6px 12px' }
            })
          ),
          h('div', { className: 'form-group' },
            h('label', { className: 'form-label' }, '공통 활동 내용 (선택된 모든 아이들에게 일괄 작성될 중심 줄거리)'),
            h('textarea', {
              className: 'form-textarea',
              value: commonObservation,
              onChange: (e) => setCommonObservation(e.target.value),
              placeholder: '예: "오전 대근육 놀이 시간에 미끄럼틀 타기를 즐겼음. 점심에는 맛있는 카레라이스를 꼭꼭 씹어 골고루 잘 식사함."'
            })
          )
        ),

        // 원아별 개별 관찰 기록
        h('h3', { style: { marginTop: '12px' } }, '선택한 원아별 개별 관찰 메모 (특이사항 추가)'),
        h('div', { className: 'individual-memo-grid' },
          selectedChildIds.map(id => {
            const child = children.find(c => c.id === id);
            if (!child) return null;
            return h('div', { key: id, className: 'individual-memo-card' },
              h('div', { className: 'individual-memo-header' },
                h('div', { className: 'child-avatar-dot' }, child.name[0]),
                h('span', { className: 'individual-memo-title' }, child.name),
                h('span', { className: 'individual-memo-meta' }, `${child.className} · 기본 특성: ${child.notes || '없음'}`)
              ),
              h('textarea', {
                className: 'form-textarea',
                style: { minHeight: '80px' },
                value: individualObservations[id] || '',
                onChange: (e) => setIndividualObservations({ ...individualObservations, [id]: e.target.value }),
                placeholder: `${child.name}이만의 개별 행동 메모 입력 (예: "가위질을 힘들어해 선생님과 손을 포개어 안전하게 도움을 받음")`
              })
            );
          })
        ),

        // 네비게이션 버튼
        h('div', { className: 'flex-row-center-between mt-20 card', style: { padding: '16px 24px' } },
          h('button', { className: 'btn btn-secondary', onClick: prevStep },
            h('i', { 'data-lucide': 'arrow-left' }),
            '이전 단계'
          ),
          h('button', { className: 'btn btn-primary', onClick: nextStep },
            '다음 단계로',
            h('i', { 'data-lucide': 'arrow-right' })
          )
        )
      ),

      /* ==================== 스텝 3: AI 옵션 설계 ==================== */
      step === 3 && h('div', { className: 'dashboard-observation-editor' },
        h('div', { className: 'options-setting-grid' },
          // 왼쪽: 일괄 설정
          h('div', { className: 'card' },
            h('h3', { style: { marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' } },
              h('i', { 'data-lucide': 'sliders' }),
              '일괄 생성 옵션'
            ),
            
            // 1. 문체
            h('div', { className: 'form-group' },
              h('label', { className: 'form-label' }, '원하는 문체'),
              h('div', { className: 'setting-segmented-control' },
                [
                  { id: 'formal', label: '격식체 (~함)' }, // 실무형
                  { id: 'friendly', label: '친근체 (~해요)' },
                  { id: 'short', label: '간결체 (~함.)' }
                ].map(t => 
                  h('div', {
                    key: t.id,
                    className: `segmented-btn ${batchOptions.tone === t.id ? 'active' : ''}`,
                    onClick: () => handleBatchOptionChange('tone', t.id)
                  }, t.label)
                )
              )
            ),

            // 2. 글 길이
            h('div', { className: 'form-group' },
              h('label', { className: 'form-label' }, '글자 분량'),
              h('div', { className: 'setting-segmented-control' },
                [
                  { id: 'short', label: '짧게 (1~2줄)' },
                  { id: 'medium', label: '보통 (3~4줄)' },
                  { id: 'long', label: '자세히 (5줄+)' }
                ].map(l => 
                  h('div', {
                    key: l.id,
                    className: `segmented-btn ${batchOptions.length === l.id ? 'active' : ''}`,
                    onClick: () => handleBatchOptionChange('length', l.id)
                  }, l.label)
                )
              )
            ),

            // 3. 발달 영역 일괄 추가 안내
            h('div', { className: 'form-group' },
              h('label', { className: 'form-label' }, '일괄 강조 발달 영역 (미선택 시 자동 분석)')
            ),
            h('div', { style: { fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5' } },
              '※ 각 아동의 교육과정(영아/유아)에 맞춰 발달 영역 이름이 매핑됩니다. 오른쪽 개별 카드에서 아이별로 다른 영역을 디테일하게 체크하실 수 있습니다.'
            )
          ),

          // 오른쪽: 원아별 상세 개별 옵션
          h('div', { className: 'card' },
            h('h3', { style: { marginBottom: '20px' } }, '원아별 개별 맞춤 발달 영역 지정'),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: '24px', maxHeight: '450px', overflowY: 'auto', paddingRight: '8px' } },
              selectedChildIds.map(id => {
                const child = children.find(c => c.id === id);
                if (!child) return null;
                
                const isInfant = child.curriculumType === 'infant';
                // 표준보육과정(영아) 6개 영역 vs 누리과정(유아) 5개 영역 로드
                const areas = window.AIService.getCurriculumAreas(child.curriculumType);
                const opts = individualOptions[id] || { tone: 'formal', length: 'medium', selectedAreas: [] };

                const handleToggleArea = (areaName) => {
                  const currentSelected = opts.selectedAreas;
                  const isExist = currentSelected.includes(areaName);
                  const nextSelected = isExist 
                    ? currentSelected.filter(a => a !== areaName)
                    : [...currentSelected, areaName];
                  
                  handleIndividualOptionChange(id, 'selectedAreas', nextSelected);
                };

                return h('div', { 
                  key: id, 
                  style: { borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' } 
                },
                  h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' } },
                    h('span', { style: { fontWeight: 'bold', fontSize: '15px' } }, 
                      `${child.name} (${child.className} · ${isInfant ? '영아' : '유아'})`
                    ),
                    // 개별 길이/문체 오버라이딩 (옵션)
                    h('div', { className: 'gap-8' },
                      h('select', {
                        className: 'form-select',
                        style: { padding: '4px 8px', fontSize: '11px' },
                        value: opts.tone,
                        onChange: (e) => handleIndividualOptionChange(id, 'tone', e.target.value)
                      },
                        h('option', { value: 'formal' }, '격식체'),
                        h('option', { value: 'friendly' }, '친근체'),
                        h('option', { value: 'short' }, '간결체')
                      ),
                      h('select', {
                        className: 'form-select',
                        style: { padding: '4px 8px', fontSize: '11px' },
                        value: opts.length,
                        onChange: (e) => handleIndividualOptionChange(id, 'length', e.target.value)
                      },
                        h('option', { value: 'short' }, '짧게'),
                        h('option', { value: 'medium' }, '보통'),
                        h('option', { value: 'long' }, '자세히')
                      )
                    )
                  ),
                  
                  // 체크박스 그리드
                  h('div', { className: 'areas-checkbox-grid' },
                    areas.map(area => {
                      const isChecked = opts.selectedAreas.includes(area.name);
                      return h('div', {
                        key: area.id,
                        className: `area-check-label ${isChecked ? 'checked' : ''}`,
                        onClick: () => handleToggleArea(area.name)
                      },
                        h('div', { className: 'area-check-box' },
                          isChecked && h('i', { 'data-lucide': 'check' })
                        ),
                        h('span', null, area.name)
                      );
                    })
                  )
                );
              })
            )
          )
        ),

        // 네비게이션 버튼
        h('div', { className: 'flex-row-center-between mt-20 card', style: { padding: '16px 24px' } },
          h('button', { className: 'btn btn-secondary', onClick: prevStep },
            h('i', { 'data-lucide': 'arrow-left' }),
            '이전 단계'
          ),
          h('button', { className: 'btn btn-accent btn-primary', onClick: handleGenerateLogs },
            h('i', { 'data-lucide': 'sparkles' }),
            'AI 보육 일지 일괄 생성 시작'
          )
        )
      ),

      /* ==================== 스텝 4: AI 생성 중 & 결과물 검토 ==================== */
      step === 4 && h('div', null,
        
        // 4-1. AI 생성 애니메이션 로딩
        isGenerating ? 
          h('div', { className: 'card ai-loader-container' },
            h('div', { className: 'ai-pulse-bubble' },
              h('i', { 'data-lucide': 'sparkles' })
            ),
            h('div', { className: 'text-center' },
              h('h3', null, 'AI가 보육 일지를 자동으로 작성하고 있습니다...'),
              h('p', { style: { color: 'var(--text-secondary)', marginTop: '8px' } }, 
                settings.aiMode === 'api' ? '실제 AI 모델(Gemini/GPT)을 호출하는 중입니다.' : '동의어 다양화 및 템플릿 알고리즘을 가동 중입니다.'
              )
            ),
            
            // 한 아동씩 작성 중인지 체크하는 가시적인 진행 상태바
            h('div', { className: 'ai-progress-status-list' },
              selectedChildIds.map(id => {
                const child = children.find(c => c.id === id);
                if (!child) return null;
                const status = generationProgress[id];
                const statusText = status === 'completed' ? '작성 완료' : 
                                   status === 'generating' ? '일지 작성 중...' : 
                                   status === 'failed' ? '작성 실패' : '대기 중';
                return h('div', { 
                  key: id, 
                  className: `ai-progress-item ${status === 'generating' ? 'active' : ''} ${status === 'completed' ? 'completed' : ''}` 
                },
                  h('span', null, `${child.name} (${child.className})`),
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                    h('span', { style: { fontSize: '12px', fontWeight: 'bold' } }, statusText),
                    h('div', { className: 'ai-progress-status-dot' })
                  )
                );
              })
            )
          ) :
          
          // 4-2. 완료 후 일지 검토 뷰포트
          h('div', { className: 'ai-results-viewport' },
            h('div', { className: 'flex-row-center-between card', style: { padding: '16px 24px' } },
              h('div', null,
                h('h3', null, '생성된 보육 일지를 검토하세요'),
                h('p', { style: { fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' } }, 
                  '교사의 의도에 맞춰 실시간 편집이 가능하며 데이터베이스 최종 저장을 완료해야 이력에 기록됩니다.'
                )
              ),
              h('div', { className: 'gap-12' },
                h('button', { 
                  className: 'btn btn-secondary', 
                  onClick: () => {
                    if (window.confirm('작성 중인 모든 일지가 지워집니다. 다시 작성하시겠습니까?')) {
                      setStep(1);
                    }
                  }
                }, '처음부터 다시 작성'),
                h('button', { className: 'btn btn-primary', onClick: handleFinalSaveAll },
                  h('i', { 'data-lucide': 'check-square' }),
                  '오늘의 일지 최종 저장'
                )
              )
            ),

            // 각 원아별로 생성된 일지 카드 렌더링
            generatedLogs.map(log => {
              const child = children.find(c => c.id === log.childId);
              const areas = window.AIService.getCurriculumAreas(log.curriculumType);
              const statusMsg = log.isSaved ? '최종 저장 완료' : (saveStatus[log.childId] || '리뷰 대기 중 (실시간 자동 임시저장)');

              return h('div', { 
                key: log.childId,
                className: `generated-log-card ${log.isSaved ? '' : 'modified'}` 
              },
                // 카드 헤더
                h('div', { className: 'card-header-badge-row' },
                  h('div', { className: 'card-header-child-tag' },
                    h('div', { className: 'child-avatar-dot' }, log.childName[0]),
                    h('div', null,
                      h('span', { className: 'child-name-label' }, log.childName),
                      h('span', { className: 'child-class-label', style: { marginLeft: '8px' } }, log.className)
                    )
                  ),
                  
                  // 액션 아이콘들
                  h('div', { className: 'result-card-actions' },
                    // 클립보드 복사
                    h('button', { 
                      className: 'action-icon-btn', 
                      title: '텍스트 클립보드 복사',
                      onClick: () => handleCopyToClipboard(log.content, log.childId)
                    },
                      h('i', { 'data-lucide': 'copy' })
                    ),
                    // TXT 다운로드
                    h('button', { 
                      className: 'action-icon-btn', 
                      title: '텍스트 파일 다운로드',
                      onClick: () => handleDownloadTxt(log.childName, log.content)
                    },
                      h('i', { 'data-lucide': 'download' })
                    )
                  )
                ),

                // API 폴백 경고 메시지 노출 (있을 경우만)
                log.isFallback && h('div', { className: 'fallback-warning-badge' },
                  h('strong', null, '⚠️ API 호출 한도/에러로 인해 로컬 시뮬레이션으로 자동 대체되었습니다:'),
                  h('div', { style: { marginTop: '4px' } }, log.fallbackMessage)
                ),

                // 실시간 편집 텍스트박스
                h('textarea', {
                  className: 'textarea-autosave-box',
                  value: log.content,
                  onChange: (e) => handleLogTextChange(log.childId, e.target.value),
                  placeholder: '일지 내용을 직접 편집하세요...'
                }),

                // 발달 분석 및 저장 상태 표기
                h('div', { className: 'flex-row-center-between', style: { flexWrap: 'wrap', gap: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '14px' } },
                  // 영역 태그 리스트
                  h('div', { className: 'analyzed-areas-tag-row' },
                    h('span', { className: 'analysis-label-text' }, '발달 분석 분류:'),
                    areas.map(area => {
                      const isSelected = log.analyzedAreas.includes(area.name);
                      // 영역별 뱃지 스타일 매핑
                      let badgeStyle = {
                        backgroundColor: isSelected ? `var(--tag-${area.id || 'social'})` : 'var(--border-color)',
                        color: isSelected ? `var(--tag-${area.id || 'social'}-text)` : 'var(--text-secondary)',
                        opacity: isSelected ? 1 : 0.6
                      };

                      return h('span', {
                        key: area.id,
                        className: 'area-tag',
                        style: badgeStyle,
                        onClick: () => handleToggleAreaTag(log.childId, area.name),
                        title: '클릭하여 영역 토글 분류 수정'
                      }, area.name);
                    })
                  ),

                  // 저장 상태 문구
                  h('div', { className: 'card-save-status-msg' },
                    h('i', { 
                      'data-lucide': log.isSaved ? 'check-circle-2' : 'edit-2', 
                      style: { color: log.isSaved ? 'var(--primary)' : 'var(--accent)', width: '14px', height: '14px' } 
                    }),
                    h('span', { style: { color: log.isSaved ? 'var(--primary)' : 'var(--text-secondary)' } }, statusMsg)
                  )
                )
              );
            })
          )
      )
    )
  );
};

// 글로벌 객체로 등록
window.Dashboard = Dashboard;
