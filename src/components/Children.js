// 원아 관리 컴포넌트
const Children = ({ children, classes, onDataChanged }) => {
  const [selectedClass, setSelectedClass] = React.useState('전체');
  const [selectedChildId, setSelectedChildId] = React.useState(null);
  const [isEditing, setIsEditing] = React.useState(false);
  const [newClassInput, setNewClassInput] = React.useState('');

  // 폼 입력 상태
  const [formData, setFormData] = React.useState({
    id: '',
    name: '',
    birthdate: '',
    className: '',
    curriculumType: 'infant',
    notes: ''
  });

  // 1. 반 필터링된 원아 목록
  const filteredChildren = React.useMemo(() => {
    if (selectedClass === '전체') return children;
    return children.filter(c => c.className === selectedClass);
  }, [children, selectedClass]);

  // 2. 현재 선택된 원아
  const selectedChild = React.useMemo(() => {
    return children.find(c => c.id === selectedChildId) || null;
  }, [children, selectedChildId]);

  // 3. 편집 모드 진입
  const handleSelectChild = (child) => {
    setSelectedChildId(child.id);
    setFormData({
      id: child.id,
      name: child.name,
      birthdate: child.birthdate,
      className: child.className,
      curriculumType: child.curriculumType || 'infant',
      notes: child.notes || ''
    });
    setIsEditing(true);
  };

  // 4. 신규 추가 폼 생성
  const handleAddNew = () => {
    setSelectedChildId(null);
    setFormData({
      id: '',
      name: '',
      birthdate: '',
      className: classes[0] || '',
      curriculumType: 'infant',
      notes: ''
    });
    setIsEditing(true);
  };

  // 5. 입력값 변경 처리
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // 6. 데이터 저장
  const handleSave = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('원아 이름을 입력해 주세요.');
      return;
    }
    if (!formData.className) {
      alert('소속 반을 선택해 주세요.');
      return;
    }

    window.AppDB.saveChild(formData);
    onDataChanged();
    setIsEditing(false);
    setSelectedChildId(null);
    alert('원아 정보가 저장되었습니다.');
  };

  // 7. 삭제 처리
  const handleDelete = (id) => {
    if (window.confirm('정말로 이 원아의 정보를 삭제하시겠습니까?')) {
      window.AppDB.deleteChild(id);
      onDataChanged();
      setIsEditing(false);
      setSelectedChildId(null);
      alert('원아 정보가 삭제되었습니다.');
    }
  };

  // 8. 새 반 추가
  const handleAddClass = (e) => {
    e.preventDefault();
    const cleanClassName = newClassInput.trim();
    if (!cleanClassName) return;

    if (classes.includes(cleanClassName)) {
      alert('이미 존재하는 반 이름입니다.');
      return;
    }

    window.AppDB.addClass(cleanClassName);
    onDataChanged();
    setNewClassInput('');
    alert(`'${cleanClassName}'이(가) 추가되었습니다.`);
  };

  return h('div', null,
    // 헤더 영역
    h('div', { className: 'content-header' },
      h('div', { className: 'header-title-container' },
        h('h2', { className: 'content-title' },
          h('i', { 'data-lucide': 'users' }),
          '원아 관리'
        ),
        h('p', { className: 'content-subtitle' }, '어린이집 원아들의 기본 정보 및 발달 특이사항을 등록하고 수정합니다.')
      ),
      h('button', { className: 'btn btn-primary', onClick: handleAddNew },
        h('i', { 'data-lucide': 'plus' }),
        '신규 원아 등록'
      )
    ),

    // 그리드 레이아웃
    h('div', { className: 'children-grid-layout' },
      // 왼쪽 영역: 반 필터 및 원아 목록
      h('div', null,
        // 반 필터 탭
        h('div', { className: 'class-filter-tabs' },
          h('div', { 
            className: `filter-tab ${selectedClass === '전체' ? 'active' : ''}`,
            onClick: () => { setSelectedClass('전체'); setSelectedChildId(null); setIsEditing(false); }
          }, '전체'),
          classes.map(cls => 
            h('div', { 
              key: cls,
              className: `filter-tab ${selectedClass === cls ? 'active' : ''}`,
              onClick: () => { setSelectedClass(cls); setSelectedChildId(null); setIsEditing(false); }
            }, cls)
          )
        ),

        // 원아 리스트
        h('div', { className: 'child-list-container' },
          filteredChildren.length === 0 ? 
            h('div', { className: 'empty-state-view', style: { padding: '40px 10px' } },
              h('i', { 'data-lucide': 'user-x', className: 'empty-state-icon' }),
              h('p', { className: 'empty-state-text' }, '등록된 원아가 없습니다.')
            ) :
            filteredChildren.map(child => 
              h('div', {
                key: child.id,
                className: `child-item-card ${selectedChildId === child.id ? 'selected' : ''}`,
                onClick: () => handleSelectChild(child)
              },
                h('div', { className: 'child-profile-info' },
                  h('div', { className: 'child-profile-name' }, child.name),
                  h('div', { className: 'child-profile-meta' }, 
                    `${child.className} · 생년월일: ${child.birthdate}`
                  ),
                  h('span', { 
                    className: `curriculum-type-badge ${child.curriculumType === 'infant' ? 'infant' : 'child'}` 
                  },
                    child.curriculumType === 'infant' ? '영아 (표준보육)' : '유아 (누리과정)'
                  )
                ),
                h('i', { 'data-lucide': 'chevron-right', style: { color: 'var(--text-secondary)' } })
              )
            )
        ),

        // 새 반 추가 폼
        h('form', { className: 'card mt-32', onSubmit: handleAddClass, style: { padding: '16px' } },
          h('label', { className: 'form-label', style: { fontSize: '12px' } }, '새로운 반 추가'),
          h('div', { style: { display: 'flex', gap: '8px', marginTop: '8px' } },
            h('input', {
              type: 'text',
              placeholder: '반 이름 입력 (예: 들꽃반)',
              className: 'form-input',
              style: { flex: 1, padding: '8px 12px', fontSize: '13px' },
              value: newClassInput,
              onChange: (e) => setNewClassInput(e.target.value)
            }),
            h('button', { type: 'submit', className: 'btn btn-secondary', style: { padding: '8px 16px', fontSize: '13px' } }, '추가')
          )
        )
      ),

      // 오른쪽 영역: 편집/상세 패널
      h('div', { className: 'child-detail-panel' },
        isEditing ? 
          h('form', { className: 'card', onSubmit: handleSave },
            h('h3', { style: { marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' } },
              formData.id ? '원아 상세 정보 수정' : '신규 원아 등록'
            ),
            
            // 이름 입력
            h('div', { className: 'form-group' },
              h('label', { className: 'form-label' }, '이름 *'),
              h('input', {
                type: 'text',
                name: 'name',
                className: 'form-input',
                value: formData.name,
                onChange: handleChange,
                placeholder: '이름을 입력하세요'
              })
            ),

            // 생년월일 입력
            h('div', { className: 'form-group' },
              h('label', { className: 'form-label' }, '생년월일 *'),
              h('input', {
                type: 'date',
                name: 'birthdate',
                className: 'form-input',
                value: formData.birthdate,
                onChange: handleChange
              })
            ),

            // 소속 반 선택
            h('div', { className: 'form-group' },
              h('label', { className: 'form-label' }, '소속 반 *'),
              h('select', {
                name: 'className',
                className: 'form-select',
                value: formData.className,
                onChange: handleChange
              },
                classes.map(cls => h('option', { key: cls, value: cls }, cls))
              )
            ),

            // 교육과정 구분 선택 (영아 vs 유아)
            h('div', { className: 'form-group' },
              h('label', { className: 'form-label' }, '발달 교육과정 구분'),
              h('div', { className: 'settings-radio-group' },
                h('div', { 
                  className: `settings-radio-label ${formData.curriculumType === 'infant' ? 'checked' : ''}`,
                  onClick: () => setFormData(prev => ({ ...prev, curriculumType: 'infant' }))
                },
                  h('div', { className: 'settings-radio-circle' }, 
                    h('div', { className: 'settings-radio-inner-dot' })
                  ),
                  h('div', null,
                    h('div', { style: { fontSize: '14px' } }, '영아 표준보육과정'),
                    h('div', { style: { fontSize: '11px', fontWeight: 'normal', opacity: 0.8 } }, '만 0세~2세 (6대 영역)')
                  )
                ),
                h('div', { 
                  className: `settings-radio-label ${formData.curriculumType === 'child' ? 'checked' : ''}`,
                  onClick: () => setFormData(prev => ({ ...prev, curriculumType: 'child' }))
                },
                  h('div', { className: 'settings-radio-circle' }, 
                    h('div', { className: 'settings-radio-inner-dot' })
                  ),
                  h('div', null,
                    h('div', { style: { fontSize: '14px' } }, '유아 누리과정'),
                    h('div', { style: { fontSize: '11px', fontWeight: 'normal', opacity: 0.8 } }, '만 3세~5세 (5대 영역)')
                  )
                )
              )
            ),

            // 개별 특이사항 입력
            h('div', { className: 'form-group' },
              h('label', { className: 'form-label' }, '원아 개별 특이사항 (AI 참고 데이터)'),
              h('textarea', {
                name: 'notes',
                className: 'form-textarea',
                style: { minHeight: '140px' },
                value: formData.notes,
                onChange: handleChange,
                placeholder: '아이의 성격, 수면 유무, 좋아하는 놀이 영역, 행동 습관 등을 적어주세요. AI가 이 내용을 분석하여 개개인 특성이 돋보이는 일지를 완성합니다.'
              })
            ),

            // 액션 버튼
            h('div', { className: 'flex-row-center-between mt-20' },
              formData.id ? 
                h('button', { 
                  type: 'button', 
                  className: 'btn btn-danger',
                  onClick: () => handleDelete(formData.id)
                }, 
                  h('i', { 'data-lucide': 'trash-2' }),
                  '삭제하기'
                ) : 
                h('div'),
              h('div', { className: 'gap-8' },
                h('button', { 
                  type: 'button', 
                  className: 'btn btn-secondary',
                  onClick: () => { setIsEditing(false); setSelectedChildId(null); }
                }, '취소'),
                h('button', { type: 'submit', className: 'btn btn-primary' }, 
                  h('i', { 'data-lucide': 'save' }),
                  '저장'
                )
              )
            )
          ) :
          h('div', { className: 'card empty-state-view', style: { minHeight: '400px' } },
            h('i', { 'data-lucide': 'user-check', style: { fontSize: '48px', color: 'var(--primary)' } }),
            h('p', { className: 'empty-state-text' }, '선택된 원아가 없습니다.'),
            h('p', { style: { fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center' } }, 
              '왼쪽 목록에서 원아를 클릭해 정보를 수정하거나,\n상단의 [신규 원아 등록] 버튼을 눌러 새로운 아이를 등록하세요.'
            )
          )
      )
    )
  );
};

// 글로벌 객체로 등록
window.Children = Children;
