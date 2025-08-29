// import { StrictMode } from 'react';
import { Box } from '@chakra-ui/react';
import { useState, useEffect } from 'react';
import Canvas from './components/canvas/canvas';

import { Live2D } from './components/canvas/live2d';
import TitleBar from './components/electron/title-bar';
import { InputSubtitle } from './components/electron/input-subtitle';
import ControlPanel from './pages/control-panel';
import { useGlobalShortcuts } from './hooks/utils/use-keyboard-shortcuts';
import VideoPlayer from './components/laundry/video-player';
import { useMediaStore } from './store';
import { AdCarousel } from './components/advertisement/ad-carousel';
import { AppProviders } from './providers';
import { useAdvertisementAudioConfig } from './hooks/sidebar/setting/use-advertisement-audio-settings';
// eslint-disable-next-line import/no-extraneous-dependencies, import/newline-after-import
import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";

function AppContent(): JSX.Element {
  // 模式：window、pet
  const [mode, setMode] = useState('window');
  // 控制面板是否打开
  const [isControlPanelOpen, setIsControlPanelOpen] = useState(false);
  // 是否全屏
  const [isFullscreen, setIsFullscreen] = useState(false);
  // 是否是Electron环境
  const isElectron = window.api !== undefined;
  // 当前视频
  const { currentVideo, videoTitle, setCurrentVideo } = useMediaStore();
  // 是否显示广告
  const { showAdvertisements } = useMediaStore();
  // 广告音频设置
  const { isAudioEnabled, isVADEnabled } = useAdvertisementAudioConfig();

  // 控制面板相关函数
  const openControlPanel = () => setIsControlPanelOpen(true);
  const closeControlPanel = () => setIsControlPanelOpen(false);

  // 注册全局快捷键（包括F11全屏）
  useGlobalShortcuts(openControlPanel, closeControlPanel, isControlPanelOpen);

  // 监听全屏状态变化
  useEffect(() => {
    if (isElectron && window.api?.onFullscreenChange) {
      const cleanup = window.api.onFullscreenChange((fullscreen: boolean) => {
        setIsFullscreen(fullscreen);
      });
      return cleanup;
    }
  }, [isElectron]);

  // 监听模式变化
  useEffect(() => {
    if (isElectron) {
      window.electron.ipcRenderer.on('pre-mode-changed', (_event, newMode) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            window.electron.ipcRenderer.send('renderer-ready-for-mode-change', newMode);
          });
        });
      });
    }
  }, [isElectron]);

  // 监听模式变化
  useEffect(() => {
    if (isElectron) {
      window.electron.ipcRenderer.on('mode-changed', (_event, newMode) => {
        setMode(newMode);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            window.electron.ipcRenderer.send('mode-change-rendered');
          });
        });
      });
    }
  }, [isElectron]);

  useEffect(() => {
    const handleResize = () => {
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 计算主容器高度 - 全屏时使用100vh，否则考虑标题栏
  const getMainContainerHeight = () => {
    if (isFullscreen) {
      return '100vh'; // 全屏模式使用整个视口高度
    }
    return isElectron ? 'calc(100vh - 30px)' : '100vh';
  };

  return (
    <>
      {mode === 'window' ? (
        <>
          {/* 只在非全屏时显示标题栏 */}
          {isElectron && !isFullscreen && <TitleBar />}
          <Box
            width="100vw"
            height={getMainContainerHeight()}
            bg="gray.900"
            color="white"
            overflow="hidden"
            position="relative"
          >
            <Canvas />
            
            {/* 控制面板 */}
            <ControlPanel 
              isOpen={isControlPanelOpen}
              onClose={closeControlPanel}
            />
          </Box>
        </>
      ) : (
        <>
          <Live2D isPet={mode === 'pet'} />
          {mode === 'pet' && (
            <InputSubtitle isPet={mode === 'pet'} />
          )}
        </>
      )}
      
      {/* 洗衣店视频播放器 */}
      {currentVideo && (
        <VideoPlayer
          src={currentVideo}
          title={videoTitle}
          autoPlay={true}
          autoClose={true}
          onClose={() => setCurrentVideo(null)}
          onEnded={() => {
            console.log('视频播放完成');
          }}
        />
      )}
      
      {/* 🎬 广告轮播系统 */}
      <AdCarousel 
        isVisible={showAdvertisements}
        enableAudioWithVAD={isVADEnabled}
        defaultAudioEnabled={isAudioEnabled}
        onRequestAdvertisements={() => {
          console.log('请求更多广告数据...');
        }}
      />
    </>
  );
}


function App(): JSX.Element {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}

export default App;

