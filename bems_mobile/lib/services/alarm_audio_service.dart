import 'dart:math' as math;
import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';

enum SirenMode { wail, yelp }

class AlarmAudioService extends ChangeNotifier {
  AlarmAudioService._internal();
  static final AlarmAudioService instance = AlarmAudioService._internal();

  final AudioPlayer _player = AudioPlayer();
  bool _isPlaying = false;
  bool _isMuted = false;
  SirenMode _currentMode = SirenMode.wail;

  Uint8List? _wailWavBytes;
  Uint8List? _yelpWavBytes;

  bool get isPlaying => _isPlaying;
  bool get isMuted => _isMuted;
  SirenMode get mode => _currentMode;

  Future<void> setMuted(bool muted) async {
    _isMuted = muted;
    if (muted && _isPlaying) {
      await stop();
    } else {
      notifyListeners();
    }
  }

  Future<void> setMode(SirenMode mode) async {
    final changed = _currentMode != mode;
    _currentMode = mode;
    notifyListeners();
    if (_isPlaying && !_isMuted && changed) {
      await _restartCurrentMode();
    }
  }

  Future<void> start([SirenMode? mode]) async {
    if (mode != null) {
      _currentMode = mode;
    }
    if (_isMuted) {
      notifyListeners();
      return;
    }
    if (_isPlaying) {
      return;
    }

    _isPlaying = true;
    notifyListeners();
    await _restartCurrentMode();
  }

  Future<void> _restartCurrentMode() async {
    try {
      await _player.stop();
      await _player.setReleaseMode(ReleaseMode.loop);
      await _player.setVolume(1.0);
      final bytes = _getWavBytes(_currentMode);
      await _player.play(BytesSource(bytes));
    } catch (e) {
      debugPrint('AlarmAudioService play notice: $e');
    }
  }

  Future<void> stop() async {
    if (!_isPlaying) return;
    _isPlaying = false;
    notifyListeners();
    try {
      await _player.stop();
    } catch (e) {
      debugPrint('AlarmAudioService stop notice: $e');
    }
  }

  Uint8List _getWavBytes(SirenMode mode) {
    if (mode == SirenMode.wail) {
      return _wailWavBytes ??= _synthesizeSirenWav(
        lfoFreqHz: 0.15,
        durationSeconds: 1.0 / 0.15, // ~6.67s full cycle
      );
    } else {
      return _yelpWavBytes ??= _synthesizeSirenWav(
        lfoFreqHz: 2.8,
        durationSeconds: 1.0 / 2.8 * 2.0, // ~0.714s (2 cycles)
      );
    }
  }

  /// Mensintesis sinyal audio sirine elektronik Polri (LFO Triangle + Square/Sawtooth + soft tanh saturation)
  /// yang identik dengan Web Audio API synthesizer pada versi web.
  Uint8List _synthesizeSirenWav({
    required double lfoFreqHz,
    required double durationSeconds,
  }) {
    const int sampleRate = 22050;
    final int numSamples = (sampleRate * durationSeconds).round();
    final int byteLength = 44 + numSamples * 2;
    final ByteData data = ByteData(byteLength);

    // RIFF WAV Header
    data.setUint32(0, 0x52494646, Endian.big); // "RIFF"
    data.setUint32(4, byteLength - 8, Endian.little);
    data.setUint32(8, 0x57415645, Endian.big); // "WAVE"
    data.setUint32(12, 0x666D7420, Endian.big); // "fmt "
    data.setUint32(16, 16, Endian.little); // Subchunk1Size (PCM)
    data.setUint16(20, 1, Endian.little); // AudioFormat = 1 (PCM)
    data.setUint16(22, 1, Endian.little); // NumChannels = 1 (Mono)
    data.setUint32(24, sampleRate, Endian.little);
    data.setUint32(28, sampleRate * 2, Endian.little); // ByteRate
    data.setUint16(32, 2, Endian.little); // BlockAlign
    data.setUint16(34, 16, Endian.little); // BitsPerSample
    data.setUint32(36, 0x64617461, Endian.big); // "data"
    data.setUint32(40, numSamples * 2, Endian.little);

    double phase = 0.0;
    const double baseFreq = 960.0;
    const double sweepDepth = 380.0; // 580 Hz .. 1340 Hz

    for (int i = 0; i < numSamples; i++) {
      final double t = i / sampleRate;
      // Triangle wave LFO in [-1, 1]
      final double lfoPhase = (t * lfoFreqHz) % 1.0;
      final double lfoTri = lfoPhase < 0.5
          ? (4.0 * lfoPhase - 1.0)
          : (3.0 - 4.0 * lfoPhase);

      final double freq = baseFreq + sweepDepth * lfoTri;
      phase = (phase + freq / sampleRate) % 1.0;

      // Square wave + Sawtooth wave mix
      final double square = phase < 0.5 ? 1.0 : -1.0;
      final double saw = 2.0 * phase - 1.0;
      final double mixed = 0.52 * square + 0.45 * saw;

      // Normalized tanh soft saturation (horn compression)
      const double k = 2.2;
      final double ePos = math.exp(k * mixed);
      final double eNeg = math.exp(-k * mixed);
      final double tanhVal = (ePos - eNeg) / (ePos + eNeg);
      final double normFactor = (math.exp(k) - math.exp(-k)) / (math.exp(k) + math.exp(-k));
      final double sample = (tanhVal / normFactor).clamp(-0.98, 0.98);

      final int pcm = (sample * 32767.0 * 0.85).round().clamp(-32768, 32767);
      data.setInt16(44 + i * 2, pcm, Endian.little);
    }

    return data.buffer.asUint8List();
  }
}
