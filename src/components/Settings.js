// 환경 설정 컴포넌트
const Settings = ({ settings, onSettingsChanged, onResetAll }) => {
  const [formData, setFormData] = React.useState({
    aiMode: 'simulation',
    apiType: 'gemini',
    apiKey: '',
    customPrompt: '',
    apiEndpoint: ''
  });

  // 1. 초기 폼 세팅
  React.useEffect(() => {
    if (settings) {
      setFormData({
        aiMode: settings.aiMode || 'simulation',
        apiType: settings.apiType || 'gemini',
        apiKey: settings.apiKey || '',
        customPrompt: settings.customPrompt || '',
        apiEndpoint: settings.apiEndpoint || ''
      });
    }
  }, [settings]);

  // 2. 값 변경 핸들러
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // 3. 설정값 저장
  const handleSave = (e) => {
    e.preventDefault();
    
    if (formData.aiMode === 'api' && !formData.apiKey.trim()) {
      alert('실제 AI 연동 모드를 활성화하려면 API Key를 필수 입력해야 합니다.');
      return;
    }

    window.AppDB.saveSettings(formData);
    onSettingsChanged();
    alert('설정이 저장되었습니다.');
  };

  // 4. 공장 초기화
  const handleReset = () => {
    if (window.confirm('경고: 정말로 모든 데이터(원아 정보, 이전 보육 일지, API 환경 설정)를 삭제하고 초기 팩토리 데이터로 되돌리시겠습니까?')) {
      window.AppDB.resetAllData();
      onResetAll();
      alert('모든 데이터가 초기화되고 기본 샘플이 다시 적재되었습니다.');
    }
  };

  return h('div', { className: 'settings-layout' },
    // 헤더 영역
    h('div', { className: 'content-header' },
      h('div', { className: 'header-title-container' },
        h('h2', { className: 'content-title' },
          h('i', { 'data-lucide': 'settings' }),
          '환경 설정'
        ),
        h('p', { className: 'content-subtitle' }, 'AI 일지 생성 동작 및 실제 API 연동을 설정하고, 데이터베이스를 백업/리셋합니다.')
      )
    ),

    h('form', { onSubmit: handleSave, className: 'settings-layout' },
      // 1. AI 생성 모드 선택
      h('div', { className: 'card settings-section-card' },
        h('h3', null, 'AI 생성 모드 설정'),
        h('div', { className: 'settings-radio-group' },
          h('div', { 
            className: `settings-radio-label ${formData.aiMode === 'simulation' ? 'checked' : ''}`,
            onClick: () => setFormData(prev => ({ ...prev, aiMode: 'simulation' }))
          },
            h('div', { className: 'settings-radio-circle' }, 
              h('div', { className: 'settings-radio-inner-dot' })
            ),
            h('div', null,
              h('div', { style: { fontSize: '15px' } }, '체험용 AI 시뮬레이션 모드'),
              h('div', { style: { fontSize: '12px', fontWeight: 'normal', opacity: 0.8, marginTop: '4px' } }, 'API 키 없이 즉시 고품질 보육 일지 자동 작성을 체험합니다.')
            )
          ),
          h('div', { 
            className: `settings-radio-label ${formData.aiMode === 'api' ? 'checked' : ''}`,
            onClick: () => setFormData(prev => ({ ...prev, aiMode: 'api' }))
          },
            h('div', { className: 'settings-radio-circle' }, 
              h('div', { className: 'settings-radio-inner-dot' })
            ),
            h('div', null,
              h('div', { style: { fontSize: '15px' } }, '실제 AI API 연동 모드'),
              h('div', { style: { fontSize: '12px', fontWeight: 'normal', opacity: 0.8, marginTop: '4px' } }, '개인 OpenAI 또는 Gemini API 키를 입력하여 스마트 일지를 생성합니다.')
            )
          )
        )
      ),

      // 2. API 상세 설정 (API 모드일 때만 활성화)
      formData.aiMode === 'api' && h('div', { className: 'card settings-section-card' },
        h('h3', null, 'AI API 상세 설정'),
        
        // API 엔진 종류 선택
        h('div', { className: 'form-group' },
          h('label', { className: 'form-label' }, 'API 서비스 제공자'),
          h('div', { className: 'settings-radio-group' },
            h('div', { 
              className: `settings-radio-label ${formData.apiType === 'gemini' ? 'checked' : ''}`,
              onClick: () => setFormData(prev => ({ ...prev, apiType: 'gemini' }))
            },
              h('div', { className: 'settings-radio-circle' }, 
                h('div', { className: 'settings-radio-inner-dot' })
              ),
              h('div', null, 'Google Gemini (추천)')
            ),
            h('div', { 
              className: `settings-radio-label ${formData.apiType === 'openai' ? 'checked' : ''}`,
              onClick: () => setFormData(prev => ({ ...prev, apiType: 'openai' }))
            },
              h('div', { className: 'settings-radio-circle' }, 
                h('div', { className: 'settings-radio-inner-dot' })
              ),
              h('div', null, 'OpenAI ChatGPT')
            )
          )
        ),

        // API Key 입력
        h('div', { className: 'form-group' },
          h('label', { className: 'form-label' }, 'API Key (보안 입력) *'),
          h('input', {
            type: 'password',
            name: 'apiKey',
            className: 'form-input',
            value: formData.apiKey,
            onChange: handleChange,
            placeholder: formData.apiType === 'gemini' ? 'Gemini API 키(AIzaSy...)를 입력하세요' : 'OpenAI API 키(sk-...)를 입력하세요'
          }),
          h('span', { className: 'settings-help-text' }, 
            '※ 키값은 브라우저 내부 LocalStorage에만 저장되며, 어떠한 외부 서버로도 무단 전송되지 않아 안심하셔도 됩니다.'
          )
        ),

        // 프록시 Endpoint (선택사항)
        h('div', { className: 'form-group' },
          h('label', { className: 'form-label' }, 'API Endpoint URL (우회/프록시 서버 - 선택사항)'),
          h('input', {
            type: 'text',
            name: 'apiEndpoint',
            className: 'form-input',
            value: formData.apiEndpoint,
            onChange: handleChange,
            placeholder: formData.apiType === 'gemini' ? '기본값: https://generativelanguage.googleapis.com' : '기본값: https://api.openai.com'
          }),
          h('span', { className: 'settings-help-text' }, 
            '기본 차단망 우회 프록시나 커스텀 게이트웨이를 사용하시는 경우에만 작성해 주세요.'
          )
        )
      ),

      // 3. 공통 AI 프롬프트 지침 추가
      h('div', { className: 'card settings-section-card' },
        h('h3', null, 'AI 일지 추가 지시사항(System Prompt)'),
        h('div', { className: 'form-group' },
          h('label', { className: 'form-label' }, '모든 일지 생성 시 AI에게 공통으로 명령할 지침'),
          h('textarea', {
            name: 'customPrompt',
            className: 'form-textarea',
            style: { minHeight: '100px' },
            value: formData.customPrompt,
            onChange: handleChange,
            placeholder: '예: "원아들의 행동을 묘사할 때 한자어를 지양하고 순우리말 위주로 써줘." 혹은 "항상 마지막 문장에는 보육교사의 칭찬과 긍정적인 다짐을 추가해 줘."'
          })
        )
      ),

      // 버튼 그룹
      h('div', { className: 'flex-row-center-between mt-20' },
        h('button', { 
          type: 'button', 
          className: 'btn btn-danger',
          onClick: handleReset
        }, 
          h('i', { 'data-lucide': 'refresh-ccw' }),
          '공장 초기화 (샘플 리로드)'
        ),
        h('button', { type: 'submit', className: 'btn btn-primary' }, 
          h('i', { 'data-lucide': 'save' }),
          '설정 저장'
        )
      )
    )
  );
};

// 글로벌 객체로 등록
window.Settings = Settings;
