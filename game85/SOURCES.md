# 教材の出典と権利関係

2026年12月28日確認。公開元の条件を踏まえた採用判断であり、旧版の違法性を判断するものではない。

## game85 で利用する資料

### 学年別配当

[文部科学省「小学校学習指導要領（平成29年告示）」](https://www.mext.go.jp/content/20230120-mxt_kyoiku02-100002604_01.pdf#page=44) 国語の別表「学年別漢字配当表」冊子42〜43頁（PDF 44〜45ページ）を原本として確認。第1〜3学年を抽出し、学年別の文字列に編集した。全440字について旧版との配当の差はなかった。

[文部科学省ウェブサイト利用規約](https://www.mext.go.jp/b_menu/1351168.htm) に沿って出典と加工を表示する。文科省が本アプリの画面、例文、音訓、筆順、学習計画を作成・監修したものではない。

### 例文・読み・用例

ゲーム用に生成AIで新たに執筆・編集。強調する読みとの対応を検査し、旧版との文章の一致を比較した。ごく一般的な短い言い回しが他の教材と一致する可能性はある。代表的な読みを扱い、配当学年で習う音訓だけに限定していない。送り仮名の区切りは補助表示。例文や別用例を外部辞書から一括転載する方式は採っていない。

### 筆画・部首

[KanjiVG](https://kanjivg.tagaini.net/) © 2009/2010/2011 Ulrich Apel. [Original SVG files](https://github.com/KanjiVG/kanjivg/tree/9b39713b8901dbd8ac7fc69d27935168e3e44553/kanji) · [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/) · [Legal code](https://creativecommons.org/licenses/by-sa/3.0/legalcode)

- `data/paths1.js`、`paths2.js`、`paths3.js` は対象文字の標準SVGから各画のパスを元の順で抽出し、学年別のオブジェクトへ変換。画数はパス数から算出する。色・太さ・再生方法は本アプリの表示処理による。
- `data/parts.js` は部首情報（general / tradit）をもとに分類と表示用の字形を編集し、日本語名を付与した。資料や辞書によって部首の選び方、名前、略形などに差がある。
- 以上の加工データ4ファイルを [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.ja) で再配布する。再利用時も元の表示・リンク・変更点・継承条件に注意する。筆順表示は一例で、学校の指導と異なる場合がある。

## Sites版の調査結果

| 資料 | 確認したこと | game85での扱い |
| --- | --- | --- |
| [旧版リンク先の配当表](https://www.mext.go.jp/a_menu/shotou/new-cs/youryou/syo/koku/__icsFiles/afieldfile/2016/10/27/1234920.pdf) | 平成20年告示版。学年の照合先として記載されていた | 平成29年告示版を直接採用 |
| [KANJIDIC2](https://www.edrdg.org/wiki/KANJIDIC_Project.html) | 旧版のデータにnpmパッケージ経由との記載あり。[EDRDGの条件](https://www.edrdg.org/edrdg/licence.html) にはCC BY-SA 4.0、表示、資料とライセンスの案内、定期更新手順等がある。単に出典名を載せれば足りるとは判断しなかった | 旧版の辞書ファイルを同梱せず、読みを新規編集。画数と部首は筆画データから用意 |
| [Kanji alive](https://kanjialive.com/credits-jp/) | 部首の出典。旧版はCC BY 3.0、現在の公式クレジットはCC BY 4.0。取得当時の版と適用条件は確定できなかった | 旧版の部首データを転用しない |
| 旧版例文 | ソース上では独立した短文データ。個々の作成経緯や第三者資料との関係は断定できない | 本アプリ用に全件を新規作成 |

Sites版は変更していない。旧版を今後も公開する場合は、旧データの入手版と表示、更新手順を確認するか、新しい教材へ差し替えることを推奨する。
