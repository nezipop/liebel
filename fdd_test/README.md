# リーベル戦記 Ver 1.02 実機FDD向け試験版 / Real floppy drive test build

[LIEBEL_V102_realfdd_test.zip](LIEBEL_V102_realfdd_test.zip)(ディスク 4 枚と説明書)

**実機での確認はまだです。** Gotek ではなく、実際のフロッピードライブで読み込めないという報告への対応です。ディスクの読み込みを、実ドライブ向けの待ち時間に戻しました。

- モーターが回りきるまでの待ちを 0.1 秒から 1 秒に戻しました
- シークのあとの待ち 2 か所を戻しました
- ヘッドの移動を最も遅い設定にしました

ゲームの内容は Ver 1.02 と同じで、Ver 1.02 のセーブと中断データもそのまま使えます。ディスクを読む場面は少し遅くなります。Gotek で遊んでいる方は、これまでの Ver 1.02 のままで問題ありません。

---

**Not yet confirmed on real hardware.** This build responds to a report that the disk could not be read on a real floppy drive (as opposed to a Gotek). The disk loader's timing has been put back to values meant for real drives: a 1 s motor spin-up wait instead of 0.1 s, two post-seek waits restored, and the slowest head step rate. The game itself is the same as Ver 1.02, and Ver 1.02 saves still work. Loading is a little slower. Gotek users can stay on Ver 1.02.
