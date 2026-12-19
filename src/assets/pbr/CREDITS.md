# 实景沙盘材质来源

以下资源按 CC0 授权使用。原始文件的出处见 [Poly Haven 许可](https://polyhaven.com/license) 和 [ambientCG 许可](https://docs.ambientcg.com/license/)。文件已随离线页面一起打包，场景运行时无需访问这些网站。

| 本地文件前缀 | 来源 | 用途 |
| --- | --- | --- |
| road | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | 道路 |
| concrete | [Rough Concrete](https://polyhaven.com/a/rough_concrete) | 混凝土结构 |
| steel | [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) | 金属护板与管线 |
| grass | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | 地被 |
| bark | [Japanese Zelkova Bark](https://polyhaven.com/a/japanese_zelkova_bark) | 树干 |
| pavers | [Concrete Pavers](https://polyhaven.com/a/concrete_pavers) | 地砖 |
| foil | [Foil 002](https://ambientcg.com/view?id=Foil002) | 卫星隔热层 |
| powder | [Metal 028](https://ambientcg.com/view?id=Metal028) | 机柜涂层 |
| brushed | [Metal 001](https://ambientcg.com/view?id=Metal001) | 精细金属表面 |
| park-leaf | [Island Tree 01](https://polyhaven.com/a/island_tree_01) | 树叶颜色、法线与透明度 |
| sunset-ggx | [Industrial Sunset 02](https://polyhaven.com/a/industrial_sunset_02) | 室外探针 |
| studio-ggx | [Photo Studio 01](https://polyhaven.com/a/photo_studio_01) | 机房反射探针 |

前九组材质使用 1024 × 1024 像素的 sRGB 基色、OpenGL 法线和 ARM 贴图。ARM 的红、绿、蓝通道分别为环境遮蔽、粗糙度和金属度。未提供遮蔽贴图时采用白色通道，最终材质参数由对应场景的着色器调整。运行时只解码当前场景使用的组，将遮蔽放入基色的透明通道，将法线 XY、粗糙度和金属度存入第二个纹理数组。

两张反射探针使用原始 RGBE 全景，按粗糙度从 0 到 1 分六级做 GGX 预过滤。各级按宽度从 1024 到 32 像素自上而下存放，使用对数亮度编码。着色器按反射方向取样，在相邻粗糙度之间插值。探针表示环境入射光，无法精确反射场景中每个运动物体。

材质不包含场景几何。建筑、车辆、设备和植被均由本项目的三维代码创建。
