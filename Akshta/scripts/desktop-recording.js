const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

function findFfmpegExecutable() {
  const msPlaywright = path.join(
    process.env.LOCALAPPDATA || '',
    'ms-playwright'
  );
  if (!fs.existsSync(msPlaywright)) return undefined;

  const dirs = fs
    .readdirSync(msPlaywright)
    .filter((dir) => dir.startsWith('ffmpeg-'))
    .sort()
    .reverse();

  for (const dir of dirs) {
    const executable = path.join(
      msPlaywright,
      dir,
      'ffmpeg-win64.exe'
    );
    if (fs.existsSync(executable)) return executable;
  }
  return undefined;
}

function startWholeScreenRecording(outputFile) {
  const ffmpegExecutable = findFfmpegExecutable();
  if (!ffmpegExecutable) {
    throw new Error('FFmpeg executable was not found');
  }

  const stopFile = `${outputFile}.stop`;
  const captureScript = path.resolve(
    __dirname,
    'capture-desktop.ps1'
  );
  const captureProcess = spawn(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      captureScript,
      '-StopFile',
      stopFile,
    ],
    {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    }
  );

  const ffmpegProcess = spawn(
    ffmpegExecutable,
    [
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      '30',
      '-vcodec',
      'mjpeg',
      '-i',
      'pipe:0',
      '-c:v',
      'libvpx-vp9',
      '-b:v',
      '2M',
      '-an',
      outputFile,
    ],
    {
      windowsHide: true,
      stdio: ['pipe', 'ignore', 'ignore'],
    }
  );

  captureProcess.stdout.pipe(ffmpegProcess.stdin);

  return {
    captureProcess,
    ffmpegProcess,
    outputFile,
    stopFile,
  };
}

async function stopWholeScreenRecording(recording) {
  if (!recording) {
    return;
  }

  fs.writeFileSync(recording.stopFile, 'stop');

  await Promise.all([
    new Promise((resolve) => {
      if (recording.captureProcess.exitCode !== null) {
        resolve();
      } else {
        recording.captureProcess.once('exit', resolve);
      }
    }),
    new Promise((resolve) => {
      if (recording.ffmpegProcess.exitCode !== null) {
        resolve();
      } else {
        recording.ffmpegProcess.once('exit', resolve);
      }
    }),
  ]);

  fs.rmSync(recording.stopFile, { force: true });
}

module.exports = {
  findFfmpegExecutable,
  startWholeScreenRecording,
  stopWholeScreenRecording,
};
