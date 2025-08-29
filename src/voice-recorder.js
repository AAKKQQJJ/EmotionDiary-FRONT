/* =============== 음성 녹음 모듈 =============== */

import { qs } from './utils.js';

/**
 * 음성 녹음 클래스 (WAV 포맷)
 */
export class VoiceRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.audioStream = null;
    this.audioChunks = [];
    this.isRecording = false;
    this.audioContext = null;
    this.analyser = null;
    this.dataArray = null;
    
    // UI 요소들
    this.recToggle = qs('#rec');
    this.micButton = qs('.mic-btn');
    this.listeningIndicator = qs('.listening');
    
    // 콜백 함수들
    this.onRecordingStart = null;
    this.onRecordingStop = null;
    this.onAudioReady = null;
    this.onError = null;
    
    this.init();
  }
  
  /**
   * 초기화
   */
  async init() {
    if (!this.recToggle || !this.micButton) {
      console.warn('음성 녹음 UI 요소를 찾을 수 없습니다.');
      return;
    }
    
    this.setupEventListeners();
    await this.checkMediaSupport();
  }
  
  /**
   * 미디어 지원 확인
   */
  async checkMediaSupport() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.handleError('이 브라우저는 음성 녹음을 지원하지 않습니다.');
      return false;
    }
    
    if (!window.MediaRecorder) {
      this.handleError('이 브라우저는 미디어 녹음을 지원하지 않습니다.');
      return false;
    }
    
    console.log('✅ 음성 녹음 지원 확인됨');
    return true;
  }
  
  /**
   * 이벤트 리스너 설정
   */
  setupEventListeners() {
    // 마이크 토글 버튼
    this.recToggle.addEventListener('change', async () => {
      if (this.recToggle.checked) {
        await this.startRecording();
      } else {
        await this.stopRecording();
      }
    });
    
    // 키보드 접근성 (스페이스바로 녹음 토글)
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && e.target === this.micButton) {
        e.preventDefault();
        this.recToggle.checked = !this.recToggle.checked;
        this.recToggle.dispatchEvent(new Event('change'));
      }
    });
  }
  
  /**
   * 녹음 시작
   */
  async startRecording() {
    try {
      console.log('🎤 음성 녹음 시작...');
      
      // 마이크 권한 요청
      this.audioStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
          channelCount: 1
        }
      });
      
      // AudioContext 생성 (음성 분석용)
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const source = this.audioContext.createMediaStreamSource(this.audioStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      
      // MediaRecorder 설정
      const options = {
        mimeType: this.getSupportedMimeType(),
        audioBitsPerSecond: 128000
      };
      
      this.mediaRecorder = new MediaRecorder(this.audioStream, options);
      this.audioChunks = [];
      
      // MediaRecorder 이벤트 리스너
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };
      
      this.mediaRecorder.onstop = () => {
        this.processRecordedAudio();
      };
      
      this.mediaRecorder.onerror = (event) => {
        this.handleError(`녹음 오류: ${event.error}`);
      };
      
      // 녹음 시작
      this.mediaRecorder.start(100); // 100ms마다 데이터 수집
      this.isRecording = true;
      
      // UI 업데이트
      this.updateUI(true);
      
      // 음성 레벨 모니터링 시작
      this.startVoiceLevelMonitoring();
      
      // 콜백 호출
      if (this.onRecordingStart) {
        this.onRecordingStart();
      }
      
      console.log('✅ 녹음 시작됨');
      
    } catch (error) {
      console.error('녹음 시작 실패:', error);
      this.handleError(this.getErrorMessage(error));
      this.resetRecording();
    }
  }
  
  /**
   * 녹음 중지
   */
  async stopRecording() {
    try {
      console.log('🛑 음성 녹음 중지...');
      
      if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
        this.mediaRecorder.stop();
      }
      
      if (this.audioStream) {
        this.audioStream.getTracks().forEach(track => track.stop());
        this.audioStream = null;
      }
      
      if (this.audioContext) {
        await this.audioContext.close();
        this.audioContext = null;
      }
      
      this.isRecording = false;
      
      // UI 업데이트
      this.updateUI(false);
      
      // 콜백 호출
      if (this.onRecordingStop) {
        this.onRecordingStop();
      }
      
      console.log('✅ 녹음 중지됨');
      
    } catch (error) {
      console.error('녹음 중지 실패:', error);
      this.handleError('녹음을 중지하는 중 오류가 발생했습니다.');
    }
  }
  
  /**
   * 녹음된 오디오 처리
   */
  async processRecordedAudio() {
    try {
      console.log('🔄 오디오 처리 중...');
      
      if (this.audioChunks.length === 0) {
        this.handleError('녹음된 오디오가 없습니다.');
        return;
      }
      
      // Blob 생성
      const audioBlob = new Blob(this.audioChunks, { 
        type: this.getSupportedMimeType() 
      });
      
      // WAV 변환
      const wavBlob = await this.convertToWav(audioBlob);
      
      // URL 생성
      const audioUrl = URL.createObjectURL(wavBlob);
      
      // 오디오 정보
      const audioInfo = {
        blob: wavBlob,
        url: audioUrl,
        duration: await this.getAudioDuration(audioUrl),
        size: wavBlob.size,
        type: 'audio/wav'
      };
      
      console.log('✅ 오디오 처리 완료:', audioInfo);
      
      // 콜백 호출
      if (this.onAudioReady) {
        this.onAudioReady(audioInfo);
      }
      
    } catch (error) {
      console.error('오디오 처리 실패:', error);
      this.handleError('오디오 처리 중 오류가 발생했습니다.');
    }
  }
  
  /**
   * WAV 포맷으로 변환
   */
  async convertToWav(audioBlob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const arrayBuffer = reader.result;
          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          
          const wavBuffer = this.audioBufferToWav(audioBuffer);
          const wavBlob = new Blob([wavBuffer], { type: 'audio/wav' });
          
          resolve(wavBlob);
        } catch (error) {
          console.warn('WAV 변환 실패, 원본 사용:', error);
          resolve(audioBlob);
        }
      };
      reader.readAsArrayBuffer(audioBlob);
    });
  }
  
  /**
   * AudioBuffer를 WAV 포맷으로 변환
   */
  audioBufferToWav(buffer) {
    const length = buffer.length;
    const sampleRate = buffer.sampleRate;
    const numberOfChannels = buffer.numberOfChannels;
    const bytesPerSample = 2;
    const blockAlign = numberOfChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = length * blockAlign;
    const bufferSize = 44 + dataSize;
    
    const arrayBuffer = new ArrayBuffer(bufferSize);
    const view = new DataView(arrayBuffer);
    
    // WAV 헤더 작성
    const writeString = (offset, string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };
    
    writeString(0, 'RIFF');
    view.setUint32(4, bufferSize - 8, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bytesPerSample * 8, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);
    
    // 오디오 데이터 작성
    let offset = 44;
    for (let i = 0; i < length; i++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const sample = Math.max(-1, Math.min(1, buffer.getChannelData(channel)[i]));
        view.setInt16(offset, sample * 0x7FFF, true);
        offset += 2;
      }
    }
    
    return arrayBuffer;
  }
  
  /**
   * 음성 레벨 모니터링
   */
  startVoiceLevelMonitoring() {
    if (!this.analyser) return;
    
    const monitorLevel = () => {
      if (!this.isRecording) return;
      
      this.analyser.getByteFrequencyData(this.dataArray);
      const average = this.dataArray.reduce((sum, value) => sum + value, 0) / this.dataArray.length;
      
      // 음성 레벨에 따른 UI 업데이트 (선택사항)
      this.updateVoiceLevel(average);
      
      requestAnimationFrame(monitorLevel);
    };
    
    requestAnimationFrame(monitorLevel);
  }
  
  /**
   * 음성 레벨 UI 업데이트
   */
  updateVoiceLevel(level) {
    // 마이크 버튼의 크기나 색상을 음성 레벨에 따라 변경 (선택사항)
    if (this.micButton) {
      const intensity = Math.min(level / 50, 1);
      this.micButton.style.transform = `scale(${1 + intensity * 0.1})`;
    }
  }
  
  /**
   * UI 업데이트
   */
  updateUI(isRecording) {
    if (this.listeningIndicator) {
      this.listeningIndicator.style.display = isRecording ? 'block' : 'none';
    }
    
    if (this.micButton) {
      this.micButton.classList.toggle('recording', isRecording);
      this.micButton.setAttribute('aria-pressed', isRecording.toString());
    }
    
    // 토글 상태 동기화
    if (this.recToggle.checked !== isRecording) {
      this.recToggle.checked = isRecording;
    }
  }
  
  /**
   * 녹음 상태 초기화
   */
  resetRecording() {
    this.isRecording = false;
    this.recToggle.checked = false;
    this.updateUI(false);
    
    if (this.audioStream) {
      this.audioStream.getTracks().forEach(track => track.stop());
      this.audioStream = null;
    }
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
  
  /**
   * 지원되는 MIME 타입 반환
   */
  getSupportedMimeType() {
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/wav'
    ];
    
    return types.find(type => MediaRecorder.isTypeSupported(type)) || '';
  }
  
  /**
   * 오디오 지속 시간 계산
   */
  async getAudioDuration(audioUrl) {
    return new Promise((resolve) => {
      const audio = new Audio(audioUrl);
      audio.addEventListener('loadedmetadata', () => {
        resolve(audio.duration || 0);
      });
      audio.addEventListener('error', () => {
        resolve(0);
      });
    });
  }
  
  /**
   * 에러 메시지 변환
   */
  getErrorMessage(error) {
    if (error.name === 'NotAllowedError') {
      return '마이크 권한이 거부되었습니다. 브라우저 설정에서 마이크 권한을 허용해주세요.';
    }
    if (error.name === 'NotFoundError') {
      return '마이크를 찾을 수 없습니다. 마이크가 연결되어 있는지 확인해주세요.';
    }
    if (error.name === 'NotSupportedError') {
      return '이 브라우저에서는 음성 녹음이 지원되지 않습니다.';
    }
    return error.message || '알 수 없는 오류가 발생했습니다.';
  }
  
  /**
   * 에러 처리
   */
  handleError(message) {
    console.error('VoiceRecorder 에러:', message);
    
    if (this.onError) {
      this.onError(message);
    }
    
    this.resetRecording();
  }
  
  /**
   * 리소스 정리
   */
  destroy() {
    this.resetRecording();
    
    if (this.recToggle) {
      this.recToggle.removeEventListener('change', this.startRecording);
    }
  }
  
  /**
   * 콜백 함수 설정
   */
  setCallbacks({ onRecordingStart, onRecordingStop, onAudioReady, onError }) {
    this.onRecordingStart = onRecordingStart;
    this.onRecordingStop = onRecordingStop;
    this.onAudioReady = onAudioReady;
    this.onError = onError;
  }
}
