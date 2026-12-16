# 历史字形与古籍影印来源

## 摹形与题记

字形取自 [識印 glyph-atlas 固定版本](https://github.com/InkStain258/glyph-atlas/tree/ff9b295ffb81e709e40aa0e851aaa51fa47f7ce9)，沿用其 [许可声明](https://github.com/InkStain258/glyph-atlas/blob/ff9b295ffb81e709e40aa0e851aaa51fa47f7ce9/LICENSES/THIRD-PARTY.md) 和 [逐层记录](https://github.com/InkStain258/glyph-atlas/blob/ff9b295ffb81e709e40aa0e851aaa51fa47f7ce9/data/licenses.js)。上游标注原字形数据来自 zhouyongh/hanzi-glyphs-svg。采用的是数字摹形，同一器物的不同著录可能重复。

| 文件前缀 | 上游题记 | 字形许可 |
| --- | --- | --- |
| oracle | 漢典拓片摹本、Oracle Bone Glyphs | [CC0 1.0](CC0-1.0.txt) 和 [CC BY 4.0](CC-BY-4.0.txt) |
| bronze | 漢典及中研院小學堂，按器名与分期著录 | CC0 1.0 |
| chu | 漢典及中研院小學堂，楚系简帛 | CC0 1.0 |
| clerical | 隶书题记，保留各条年代 | CC0 1.0 |

甲骨字形署名沿用上游声明。Li, Qing-sheng & Bian, Yu-lin (2026), [Oracle Bone Glyphs: Parametric Vector Dataset (v0.3)](https://doi.org/10.5281/zenodo.22467946)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。上游将字形编入网页字体。本站原样保存四层 CSS 与 WOFF2，从 data/meta 的字头和有序题记中提取 JSON，显示时筛除无出处记录。原始序号 0 为默认字形，1–8 分别对应 ss01–ss08。不要重排同字题记。部分题记含私用区编码或未定释读，使用时应核对著录原件。

## 国家图书馆藏本

下列文件经 Wikimedia Commons 获取。原书为公版古籍，按档案页所述的公版机械扫描件处理。下载原 PDF 后将指定跨页转为本地 JPEG，保留整页及馆藏水印。红框仅在网页叠加。页码从 PDF 第一页起计，栏次按半页从右向左计，含篇题栏。摘录由本站参照原页录入，部分异体按通行字转写并加标点，简释供查阅。

| 版本 | 档案 | 本地 PDF 页码 |
| --- | --- | --- |
| 1873 年陈昌治本《说文解字》 | [第一册](https://commons.wikimedia.org/wiki/File:NLC892-312002098744-312888_說文解字_十五卷_第1冊.pdf) | 15、16 |
| 同上 | [第四册](https://commons.wikimedia.org/wiki/File:NLC892-312002098744-312891_說文解字_十五卷_第4冊.pdf) | 49、57 |
| 同上 | [第五册](https://commons.wikimedia.org/wiki/File:NLC892-312002098744-312896_說文解字_十五卷_第5冊.pdf) | 3、60 |
| 同上 | [第六册](https://commons.wikimedia.org/wiki/File:NLC892-312002098744-312897_說文解字_十五卷_第6冊.pdf) | 3、20、55、97 |
| 1877 年成都尊经书院刻段玉裁《说文解字注》 | [第一册](https://commons.wikimedia.org/wiki/File:NLC892-312002095946-313748_說文解字注_十五卷_第1冊.pdf) | 16、17 |

陈本寻页参考 [開元小篆底本清单](https://github.com/frankslin/kaiyuan-small-seal-font/blob/97433695858330ec9fdb7de9c4604da2f635eba6/sources/manifest.yaml) 及其字头定位数据，再逐条查看原页。C 编号取自 [Unicode SealSources](../ucd/SealSources.txt)。尊经书院本独立标页，不采用经韵楼本 D 编号进行定位。未经核实的条目仅提供编号与资料缺口提示。
