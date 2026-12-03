(function () {
    'use strict';

    /**
     * База реальних бенчмарків PCPicker (High налаштування, без RT/FG, еталон стенду — 32 ГБ DDR5).
     * featured: true — гра відображається на картці збірки за замовчуванням (5 ігор).
     * Усі 15 ігор доступні у виборі гри, таблиці порівняння та модальному вікні порівняння FPS.
     */
    const GAMES = [
        // 5 базових ігор (показуються на картці збірки за замовчуванням)
        { key: 'cs2',          name: 'Counter-Strike 2',       genre: 'Кіберспорт',     maxScale: 460, featured: true  },
        { key: 'fortnite',     name: 'Fortnite (High)',        genre: 'Battle Royale',  maxScale: 260, featured: true  },
        { key: 'gtav',         name: 'GTA V Enhanced',         genre: 'Відкритий світ', maxScale: 200, featured: true  },
        { key: 'cyberpunk',    name: 'Cyberpunk 2077',         genre: 'Action / RPG',   maxScale: 160, featured: true  },
        { key: 'stalker2',     name: 'S.T.A.L.K.E.R. 2',       genre: 'UE5 / Світ',     maxScale: 140, featured: true  },

        // +10 додаткових ігор (доступні через кнопку вибору/порівняння ігор)
        { key: 'valorant',     name: 'Valorant',               genre: 'Кіберспорт',     maxScale: 520, featured: false },
        { key: 'marvelrivals', name: 'Marvel Rivals',          genre: 'UE5 Шутер',      maxScale: 240, featured: false },
        { key: 'rdr2',         name: 'Red Dead Redemption 2',  genre: 'Відкритий світ', maxScale: 180, featured: false },
        { key: 'wukong',       name: 'Black Myth: Wukong',     genre: 'UE5 Важка',      maxScale: 140, featured: false },
        { key: 'doom',         name: 'DOOM: The Dark Ages',    genre: 'Шутер',          maxScale: 180, featured: false },
        { key: 'spiderman2',   name: "Marvel's Spider-Man 2",  genre: 'Action / Світ',  maxScale: 170, featured: false },
        { key: 'bg3',          name: "Baldur's Gate 3",        genre: 'RPG (CPU)',      maxScale: 180, featured: false },
        { key: 'witcher3',     name: 'The Witcher 3 Next-Gen', genre: 'Action / RPG',   maxScale: 170, featured: false },
        { key: 'horizon',      name: 'Horizon Forbidden West', genre: 'Відкритий світ', maxScale: 160, featured: false },
        { key: 'hogwarts',     name: 'Hogwarts Legacy',        genre: 'Відкритий світ', maxScale: 160, featured: false }
    ];

    // Реальний середній FPS відеокарт (при розкритті флагманським CPU типу 9800X3D / 9950X3D + 32 ГБ DDR5)
    const GPU_BENCHMARKS = [
        {
            pattern: /RTX\s*5090/i,
            fps: {
                '1080p': { cs2: 540, fortnite: 270, gtav: 215, cyberpunk: 172, stalker2: 140, valorant: 620, marvelrivals: 245, rdr2: 198, wukong: 138, doom: 185, spiderman2: 175, bg3: 185, witcher3: 176, horizon: 168, hogwarts: 165 },
                '1440p': { cs2: 460, fortnite: 230, gtav: 185, cyberpunk: 142, stalker2: 116, valorant: 540, marvelrivals: 205, rdr2: 168, wukong: 112, doom: 154, spiderman2: 146, bg3: 162, witcher3: 148, horizon: 140, hogwarts: 138 },
                '4K':    { cs2: 330, fortnite: 162, gtav: 132, cyberpunk: 96,  stalker2: 78,  valorant: 390, marvelrivals: 142, rdr2: 118, wukong: 74,  doom: 108, spiderman2: 102, bg3: 118, witcher3: 104, horizon: 96,  hogwarts: 94  }
            }
        },
        {
            pattern: /RTX\s*4090/i,
            fps: {
                '1080p': { cs2: 500, fortnite: 250, gtav: 200, cyberpunk: 156, stalker2: 128, valorant: 580, marvelrivals: 225, rdr2: 185, wukong: 124, doom: 168, spiderman2: 160, bg3: 174, witcher3: 162, horizon: 154, hogwarts: 150 },
                '1440p': { cs2: 420, fortnite: 208, gtav: 168, cyberpunk: 126, stalker2: 102, valorant: 495, marvelrivals: 186, rdr2: 152, wukong: 98,  doom: 138, spiderman2: 130, bg3: 148, witcher3: 132, horizon: 125, hogwarts: 122 },
                '4K':    { cs2: 290, fortnite: 142, gtav: 116, cyberpunk: 84,  stalker2: 68,  valorant: 350, marvelrivals: 124, rdr2: 104, wukong: 64,  doom: 94,  spiderman2: 88,  bg3: 104, witcher3: 90,  horizon: 83,  hogwarts: 81  }
            }
        },
        {
            pattern: /RTX\s*5080/i,
            fps: {
                '1080p': { cs2: 470, fortnite: 230, gtav: 188, cyberpunk: 144, stalker2: 116, valorant: 545, marvelrivals: 208, rdr2: 172, wukong: 114, doom: 154, spiderman2: 148, bg3: 162, witcher3: 150, horizon: 142, hogwarts: 138 },
                '1440p': { cs2: 385, fortnite: 188, gtav: 154, cyberpunk: 114, stalker2: 92,  valorant: 455, marvelrivals: 168, rdr2: 138, wukong: 88,  doom: 124, spiderman2: 118, bg3: 136, witcher3: 120, horizon: 112, hogwarts: 110 },
                '4K':    { cs2: 255, fortnite: 122, gtav: 102, cyberpunk: 72,  stalker2: 58,  valorant: 310, marvelrivals: 108, rdr2: 90,  wukong: 55,  doom: 81,  spiderman2: 76,  bg3: 92,  witcher3: 78,  horizon: 72,  hogwarts: 70  }
            }
        },
        {
            pattern: /9070\s*XT|7900\s*XTX|RTX\s*4080/i,
            fps: {
                '1080p': { cs2: 440, fortnite: 215, gtav: 176, cyberpunk: 132, stalker2: 106, valorant: 515, marvelrivals: 194, rdr2: 162, wukong: 104, doom: 144, spiderman2: 138, bg3: 154, witcher3: 140, horizon: 132, hogwarts: 128 },
                '1440p': { cs2: 355, fortnite: 172, gtav: 142, cyberpunk: 104, stalker2: 83,  valorant: 420, marvelrivals: 154, rdr2: 128, wukong: 80,  doom: 114, spiderman2: 108, bg3: 126, witcher3: 110, horizon: 103, hogwarts: 100 },
                '4K':    { cs2: 230, fortnite: 110, gtav: 92,  cyberpunk: 65,  stalker2: 52,  valorant: 280, marvelrivals: 98,  rdr2: 82,  wukong: 49,  doom: 73,  spiderman2: 68,  bg3: 84,  witcher3: 70,  horizon: 65,  hogwarts: 63  }
            }
        },
        {
            pattern: /5070\s*Ti|4070\s*Ti|7900\s*XT/i,
            fps: {
                '1080p': { cs2: 405, fortnite: 196, gtav: 162, cyberpunk: 120, stalker2: 96,  valorant: 475, marvelrivals: 178, rdr2: 148, wukong: 94,  doom: 132, spiderman2: 126, bg3: 142, witcher3: 128, horizon: 120, hogwarts: 116 },
                '1440p': { cs2: 320, fortnite: 152, gtav: 128, cyberpunk: 92,  stalker2: 73,  valorant: 380, marvelrivals: 138, rdr2: 114, wukong: 71,  doom: 102, spiderman2: 96,  bg3: 114, witcher3: 98,  horizon: 92,  hogwarts: 89  },
                '4K':    { cs2: 200, fortnite: 94,  gtav: 80,  cyberpunk: 55,  stalker2: 44,  valorant: 245, marvelrivals: 84,  rdr2: 70,  wukong: 42,  doom: 62,  spiderman2: 58,  bg3: 74,  witcher3: 60,  horizon: 55,  hogwarts: 53  }
            }
        },
        {
            pattern: /RX\s*9070|RTX\s*5070|4070\s*Super|7900\s*GRE/i,
            fps: {
                '1080p': { cs2: 375, fortnite: 182, gtav: 150, cyberpunk: 108, stalker2: 87,  valorant: 440, marvelrivals: 164, rdr2: 135, wukong: 85,  doom: 120, spiderman2: 114, bg3: 132, witcher3: 116, horizon: 110, hogwarts: 106 },
                '1440p': { cs2: 290, fortnite: 138, gtav: 116, cyberpunk: 81,  stalker2: 65,  valorant: 345, marvelrivals: 125, rdr2: 102, wukong: 63,  doom: 91,  spiderman2: 86,  bg3: 104, witcher3: 88,  horizon: 82,  hogwarts: 79  },
                '4K':    { cs2: 175, fortnite: 82,  gtav: 70,  cyberpunk: 47,  stalker2: 38,  valorant: 215, marvelrivals: 74,  rdr2: 61,  wukong: 36,  doom: 54,  spiderman2: 50,  bg3: 66,  witcher3: 52,  horizon: 48,  hogwarts: 46  }
            }
        },
        {
            pattern: /7800\s*XT|RTX\s*4070/i,
            fps: {
                '1080p': { cs2: 345, fortnite: 168, gtav: 138, cyberpunk: 96,  stalker2: 78,  valorant: 405, marvelrivals: 150, rdr2: 124, wukong: 76,  doom: 108, spiderman2: 104, bg3: 122, witcher3: 105, horizon: 98,  hogwarts: 95  },
                '1440p': { cs2: 265, fortnite: 126, gtav: 105, cyberpunk: 72,  stalker2: 58,  valorant: 315, marvelrivals: 112, rdr2: 92,  wukong: 56,  doom: 81,  spiderman2: 77,  bg3: 94,  witcher3: 78,  horizon: 73,  hogwarts: 70  },
                '4K':    { cs2: 155, fortnite: 74,  gtav: 62,  cyberpunk: 41,  stalker2: 33,  valorant: 190, marvelrivals: 65,  rdr2: 54,  wukong: 31,  doom: 47,  spiderman2: 44,  bg3: 58,  witcher3: 45,  horizon: 42,  hogwarts: 40  }
            }
        },
        {
            pattern: /9060\s*XT|7700\s*XT|RX\s*6800|RTX\s*3080/i,
            fps: {
                '1080p': { cs2: 315, fortnite: 155, gtav: 128, cyberpunk: 88,  stalker2: 71,  valorant: 375, marvelrivals: 138, rdr2: 114, wukong: 69,  doom: 98,  spiderman2: 94,  bg3: 112, witcher3: 96,  horizon: 90,  hogwarts: 87  },
                '1440p': { cs2: 235, fortnite: 114, gtav: 96,  cyberpunk: 64,  stalker2: 51,  valorant: 285, marvelrivals: 101, rdr2: 83,  wukong: 49,  doom: 72,  spiderman2: 68,  bg3: 85,  witcher3: 70,  horizon: 65,  hogwarts: 62  },
                '4K':    { cs2: 135, fortnite: 65,  gtav: 55,  cyberpunk: 35,  stalker2: 28,  valorant: 165, marvelrivals: 57,  rdr2: 47,  wukong: 27,  doom: 40,  spiderman2: 38,  bg3: 51,  witcher3: 39,  horizon: 36,  hogwarts: 34  }
            }
        },
        {
            pattern: /5060\s*Ti|4060\s*Ti|6750\s*XT|6700\s*XT|RTX\s*3070/i,
            fps: {
                '1080p': { cs2: 285, fortnite: 142, gtav: 118, cyberpunk: 78,  stalker2: 63,  valorant: 340, marvelrivals: 125, rdr2: 104, wukong: 61,  doom: 88,  spiderman2: 84,  bg3: 102, witcher3: 86,  horizon: 80,  hogwarts: 77  },
                '1440p': { cs2: 205, fortnite: 100, gtav: 85,  cyberpunk: 54,  stalker2: 43,  valorant: 250, marvelrivals: 88,  rdr2: 73,  wukong: 42,  doom: 62,  spiderman2: 58,  bg3: 75,  witcher3: 60,  horizon: 56,  hogwarts: 53  },
                '4K':    { cs2: 115, fortnite: 54,  gtav: 46,  cyberpunk: 28,  stalker2: 22,  valorant: 140, marvelrivals: 47,  rdr2: 39,  wukong: 21,  doom: 33,  spiderman2: 31,  bg3: 43,  witcher3: 32,  horizon: 29,  hogwarts: 27  }
            }
        },
        {
            pattern: /RTX\s*5060|RTX\s*4060|Arc\s*B580|7600\s*XT|3060\s*Ti/i,
            fps: {
                '1080p': { cs2: 260, fortnite: 132, gtav: 108, cyberpunk: 71,  stalker2: 57,  valorant: 315, marvelrivals: 114, rdr2: 94,  wukong: 55,  doom: 80,  spiderman2: 76,  bg3: 94,  witcher3: 78,  horizon: 73,  hogwarts: 70  },
                '1440p': { cs2: 180, fortnite: 90,  gtav: 76,  cyberpunk: 48,  stalker2: 38,  valorant: 225, marvelrivals: 78,  rdr2: 64,  wukong: 37,  doom: 55,  spiderman2: 51,  bg3: 67,  witcher3: 53,  horizon: 49,  hogwarts: 46  },
                '4K':    { cs2: 98,  fortnite: 47,  gtav: 40,  cyberpunk: 24,  stalker2: 19,  valorant: 122, marvelrivals: 41,  rdr2: 33,  wukong: 18,  doom: 28,  spiderman2: 26,  bg3: 37,  witcher3: 27,  horizon: 25,  hogwarts: 23  }
            }
        },
        {
            pattern: /Arc\s*A770/i,
            fps: {
                '1080p': { cs2: 235, fortnite: 122, gtav: 100, cyberpunk: 68,  stalker2: 54,  valorant: 285, marvelrivals: 105, rdr2: 88,  wukong: 52,  doom: 75,  spiderman2: 72,  bg3: 88,  witcher3: 74,  horizon: 69,  hogwarts: 67  },
                '1440p': { cs2: 168, fortnite: 86,  gtav: 72,  cyberpunk: 47,  stalker2: 37,  valorant: 210, marvelrivals: 74,  rdr2: 62,  wukong: 36,  doom: 53,  spiderman2: 49,  bg3: 64,  witcher3: 51,  horizon: 48,  hogwarts: 46  },
                '4K':    { cs2: 95,  fortnite: 46,  gtav: 39,  cyberpunk: 25,  stalker2: 20,  valorant: 118, marvelrivals: 40,  rdr2: 33,  wukong: 19,  doom: 28,  spiderman2: 26,  bg3: 36,  witcher3: 27,  horizon: 25,  hogwarts: 24  }
            }
        },
        {
            pattern: /RX\s*7600|6650\s*XT|RTX\s*3060/i,
            fps: {
                '1080p': { cs2: 230, fortnite: 118, gtav: 96,  cyberpunk: 63,  stalker2: 50,  valorant: 280, marvelrivals: 100, rdr2: 84,  wukong: 48,  doom: 70,  spiderman2: 67,  bg3: 84,  witcher3: 69,  horizon: 64,  hogwarts: 61  },
                '1440p': { cs2: 155, fortnite: 78,  gtav: 65,  cyberpunk: 41,  stalker2: 32,  valorant: 195, marvelrivals: 67,  rdr2: 55,  wukong: 31,  doom: 47,  spiderman2: 44,  bg3: 58,  witcher3: 45,  horizon: 42,  hogwarts: 39  },
                '4K':    { cs2: 82,  fortnite: 39,  gtav: 33,  cyberpunk: 20,  stalker2: 16,  valorant: 102, marvelrivals: 34,  rdr2: 27,  wukong: 15,  doom: 23,  spiderman2: 21,  bg3: 31,  witcher3: 22,  horizon: 20,  hogwarts: 19  }
            }
        },
        {
            pattern: /RX\s*6600|Arc\s*A750|Arc\s*B570|RTX\s*3050/i,
            fps: {
                '1080p': { cs2: 195, fortnite: 102, gtav: 82,  cyberpunk: 52,  stalker2: 41,  valorant: 240, marvelrivals: 84,  rdr2: 72,  wukong: 39,  doom: 58,  spiderman2: 55,  bg3: 72,  witcher3: 57,  horizon: 53,  hogwarts: 50  },
                '1440p': { cs2: 128, fortnite: 65,  gtav: 53,  cyberpunk: 33,  stalker2: 26,  valorant: 160, marvelrivals: 54,  rdr2: 45,  wukong: 25,  doom: 37,  spiderman2: 35,  bg3: 47,  witcher3: 36,  horizon: 33,  hogwarts: 31  },
                '4K':    { cs2: 65,  fortnite: 31,  gtav: 26,  cyberpunk: 15,  stalker2: 12,  valorant: 82,  marvelrivals: 26,  rdr2: 21,  wukong: 11,  doom: 18,  spiderman2: 16,  bg3: 24,  witcher3: 17,  horizon: 15,  hogwarts: 14  }
            }
        },
        {
            pattern: /1660|1650|6500|A580|A380/i,
            fps: {
                '1080p': { cs2: 145, fortnite: 76,  gtav: 62,  cyberpunk: 36,  stalker2: 28,  valorant: 185, marvelrivals: 62,  rdr2: 54,  wukong: 26,  doom: 40,  spiderman2: 38,  bg3: 54,  witcher3: 40,  horizon: 37,  hogwarts: 34  },
                '1440p': { cs2: 88,  fortnite: 45,  gtav: 37,  cyberpunk: 21,  stalker2: 16,  valorant: 115, marvelrivals: 37,  rdr2: 31,  wukong: 15,  doom: 24,  spiderman2: 22,  bg3: 33,  witcher3: 23,  horizon: 21,  hogwarts: 19  },
                '4K':    { cs2: 42,  fortnite: 21,  gtav: 17,  cyberpunk: 10,  stalker2: 8,   valorant: 55,  marvelrivals: 17,  rdr2: 14,  wukong: 7,   doom: 11,  spiderman2: 10,  bg3: 16,  witcher3: 11,  horizon: 10,  hogwarts: 9   }
            }
        }
    ];

    // Максимальний FPS, який може підготувати процесор у 1080p High (з топовою GPU, напр. RTX 5090)
    const CPU_CAPS = [
        {
            pattern: /9850X3D|9950X3D|9800X3D|7950X3D|7800X3D/i,
            caps: { cs2: 550, fortnite: 265, gtav: 210, cyberpunk: 168, stalker2: 138, valorant: 640, marvelrivals: 240, rdr2: 195, wukong: 145, doom: 185, spiderman2: 175, bg3: 185, witcher3: 175, horizon: 168, hogwarts: 162 }
        },
        {
            pattern: /9950X|7950X|14900K|Ultra\s*9|285K/i,
            caps: { cs2: 470, fortnite: 240, gtav: 195, cyberpunk: 156, stalker2: 126, valorant: 560, marvelrivals: 215, rdr2: 185, wukong: 136, doom: 172, spiderman2: 162, bg3: 166, witcher3: 162, horizon: 156, hogwarts: 150 }
        },
        {
            pattern: /5700X3D|5800X3D/i,
            caps: { cs2: 415, fortnite: 215, gtav: 175, cyberpunk: 140, stalker2: 112, valorant: 495, marvelrivals: 192, rdr2: 168, wukong: 124, doom: 155, spiderman2: 146, bg3: 152, witcher3: 146, horizon: 140, hogwarts: 135 }
        },
        {
            pattern: /9700X|7700X|14700|13700|Ultra\s*7|265K|270K/i,
            caps: { cs2: 395, fortnite: 205, gtav: 168, cyberpunk: 136, stalker2: 108, valorant: 470, marvelrivals: 184, rdr2: 162, wukong: 120, doom: 150, spiderman2: 140, bg3: 144, witcher3: 140, horizon: 135, hogwarts: 130 }
        },
        {
            pattern: /9600X|7600X|14600|13600|Ultra\s*5|245K|250K/i,
            caps: { cs2: 360, fortnite: 192, gtav: 158, cyberpunk: 128, stalker2: 102, valorant: 430, marvelrivals: 172, rdr2: 152, wukong: 114, doom: 140, spiderman2: 132, bg3: 134, witcher3: 132, horizon: 126, hogwarts: 122 }
        },
        {
            pattern: /7500F|7600|14400|13400|12600/i,
            caps: { cs2: 330, fortnite: 178, gtav: 146, cyberpunk: 118, stalker2: 94,  valorant: 395, marvelrivals: 158, rdr2: 140, wukong: 106, doom: 130, spiderman2: 122, bg3: 122, witcher3: 122, horizon: 116, hogwarts: 112 }
        },
        {
            pattern: /5700X|5600X|5600|12400/i,
            caps: { cs2: 275, fortnite: 152, gtav: 126, cyberpunk: 100, stalker2: 80,  valorant: 330, marvelrivals: 135, rdr2: 120, wukong: 92,  doom: 112, spiderman2: 105, bg3: 104, witcher3: 104, horizon: 100, hogwarts: 96  }
        },
        {
            pattern: /5500|3600|14100|13100|12100/i,
            caps: { cs2: 215, fortnite: 124, gtav: 102, cyberpunk: 78,  stalker2: 62,  valorant: 265, marvelrivals: 108, rdr2: 96,  wukong: 74,  doom: 90,  spiderman2: 84,  bg3: 82,  witcher3: 84,  horizon: 80,  hogwarts: 76  }
        }
    ];

    function buildScaledMap(k, mult) {
        const res = {};
        GAMES.forEach((g) => {
            res[g.key] = Math.round(g.maxScale * 0.55 * k * mult);
        });
        return res;
    }

    function findGpuEntry(gpuPart) {
        const name = String(gpuPart?.name || '');
        const found = GPU_BENCHMARKS.find((item) => item.pattern.test(name));
        if (found) return found.fps;

        const price = Math.max(4000, Number(gpuPart?.priceUah || 12000));
        const k = Math.max(0.45, Math.min(2.1, price / 14500));
        return {
            '1080p': buildScaledMap(k, 1.0),
            '1440p': buildScaledMap(k, 0.72),
            '4K':    buildScaledMap(k, 0.40)
        };
    }

    function findCpuCaps(cpuPart) {
        const name = String(cpuPart?.name || '');
        const found = CPU_CAPS.find((item) => item.pattern.test(name));
        if (found) return found.caps;

        const price = Math.max(2500, Number(cpuPart?.priceUah || 6000));
        const k = Math.max(0.6, Math.min(1.4, price / 6500));
        return buildScaledMap(k, 1.25);
    }

    function calculate(partsList, resolution, selectedGameKey) {
        const res = ['1080p', '1440p', '4K'].includes(resolution) ? resolution : '1080p';
        const gpu = partsList.find((p) => p.rawCategory === 'GPU');
        const cpu = partsList.find((p) => p.rawCategory === 'CPU');
        const ram = partsList.find((p) => p.rawCategory === 'RAM');

        const gpuResMap = findGpuEntry(gpu)[res];
        const cpuCaps = findCpuCaps(cpu);

        const ramName = String(ram?.name || '');
        const ramGb = Number((ramName.match(/(\d+)\s*(gb|гб)/i) || [])[1] || 16);
        const isDdr5 = /\bddr5\b/i.test(ramName) || String(ram?.ramType || '').toUpperCase() === 'DDR5';

        // Еталон стенду — 32 ГБ DDR5 (коефіцієнт 1.00)
        const ramGpuMult = ramGb >= 32 ? 1.0 : (ramGb <= 8 ? 0.85 : 0.97);
        const ramCpuMult = (ramGb >= 32 ? 1.0 : (ramGb <= 8 ? 0.82 : 0.96)) * (isDdr5 ? 1.0 : 0.95);

        let cpuLimitedCount = 0;
        let gpuLimitedCount = 0;

        const allGames = GAMES.map((game) => {
            const rawGpuFps = (gpuResMap[game.key] ?? 60) * ramGpuMult;
            const rawCpuCap = (cpuCaps[game.key] ?? 120) * ramCpuMult;

            const gpuFps = Math.max(15, Math.round(rawGpuFps));
            const cpuCap = Math.max(15, Math.round(rawCpuCap));
            const fps = Math.min(gpuFps, cpuCap);

            let limitedBy = 'BALANCED';
            if (cpuCap < gpuFps * 0.95) {
                limitedBy = 'CPU';
                cpuLimitedCount++;
            } else if (gpuFps < cpuCap * 0.85) {
                limitedBy = 'GPU';
                gpuLimitedCount++;
            }

            const pct = Math.min(100, Math.max(10, Math.round((fps / game.maxScale) * 100)));
            const tierClass = fps >= 60 ? '' : (fps >= 40 ? 'is-mid' : 'is-low');

            return {
                key: game.key,
                name: game.name,
                genre: game.genre,
                featured: game.featured,
                isSelected: Boolean(selectedGameKey && game.key === selectedGameKey),
                fps,
                gpuFps,
                cpuCap,
                limitedBy,
                pct,
                tierClass
            };
        });

        // На картці показуємо вибрану гру першою (якщо обрана) + базові ігри (всього 5)
        let cardGames = [];
        const picked = selectedGameKey ? allGames.find((g) => g.key === selectedGameKey) : null;
        if (picked) {
            cardGames = [picked, ...allGames.filter((g) => g.featured && g.key !== picked.key)].slice(0, 5);
        } else {
            cardGames = allGames.filter((g) => g.featured).slice(0, 5);
        }

        let balanceHint = 'Збалансована зв’язка CPU + GPU';
        if (cpuLimitedCount >= 4) {
            balanceHint = 'Упор у процесор (CPU bottleneck)';
        } else if (gpuLimitedCount >= 10) {
            balanceHint = 'Упор у відеокарту (оптимально для ігор)';
        }

        return {
            games: cardGames,
            allGames,
            balanceHint
        };
    }

    function compareBuilds(buildsNormalized, gameKey, resolution) {
        const targetKey = GAMES.some((g) => g.key === gameKey) ? gameKey : GAMES[0].key;
        const rows = buildsNormalized.map((item, idx) => {
            const calc = calculate(item.parts, resolution, targetKey);
            const gameData = calc.allGames.find((g) => g.key === targetKey) || calc.allGames[0];
            return {
                buildIndex: idx,
                meta: item.meta,
                title: item.title,
                cpuName: item.cpuName,
                gpuName: item.gpuName,
                totalDisplay: item.totalDisplay,
                gameData,
                allGames: calc.allGames,
                balanceHint: calc.balanceHint
            };
        });

        const maxFps = Math.max(...rows.map((r) => r.gameData.fps));
        const baseFps = rows[0]?.gameData.fps || maxFps || 1;

        return rows.map((r) => ({
            ...r,
            isBest: rows.length > 1 && r.gameData.fps === maxFps,
            diffPct: Math.round(((r.gameData.fps - baseFps) / baseFps) * 100)
        }));
    }

    window.PCPickerFpsEngine = {
        GAMES,
        GPU_BENCHMARKS,
        CPU_CAPS,
        calculate,
        compareBuilds
    };
})();