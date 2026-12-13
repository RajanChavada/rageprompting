const gallery={
  "headline": "The plain prompt won four of six blind picks.",
  "finding": "All three approaches passed all 36 checks. The readers went for a child’s reply, a jellyfish reaching through a handle, the clearest swimming and help an editor could use on deadline. The default skill (V5) won motion design. The optional challenge (V6) won the film opening.",
  "second": "All three editors who received a bug report fixed both the example and a related case. So did all three given only a general request to improve the result. No earlier check broke.",
  "different": "All three V6 stories used familiar knocks again. With one extra paragraph, none did. A blind reader found two distinct reasons to return per group, liked all six reversals and chose the boat hook story from the first group.",
  "results": {
    "animation": {
      "pass": {
        "plain": 6,
        "v5": 6,
        "v6": 6
      },
      "winner": "Plain",
      "notes": {
        "plain": "Three breaths. The bell has already lifted while the tips still swing right. This read best on the tiny dial.",
        "v5": "Two slow strokes. The rim rolls back to show four pink rings. The side swing sometimes draws attention away from the push.",
        "v6": "The arms separate as the jelly banks at four seconds. Some fine strands disappear on a small display."
      }
    },
    "photography": {
      "pass": {
        "plain": 6,
        "v5": 6,
        "v6": 6
      },
      "winner": "Plain",
      "notes": {
        "plain": "A ruffled arm slips behind the handle and reappears inside it. The bell reaches the edge of the space for the name.",
        "v5": "The radio is clear even in a thumbnail. The jelly’s arms nearly disappear at that size.",
        "v6": "Look for the screw through the bell. The fringe on the left almost touches the edge of the photograph."
      }
    },
    "writing": {
      "pass": {
        "plain": 6,
        "v5": 6,
        "v6": 6
      },
      "winner": "Plain",
      "notes": {
        "plain": "The child answers two knocks with three. The word “No” dismisses the child in one direction and the chain in the other.",
        "v5": "When the hook stops moving, the same goodnight comes from inside the tug. It takes a second reading to place the taps.",
        "v6": "Switch off the pump. The order of the lines determines whether the taps stop. This version fit the music in the finished film."
      }
    },
    "video": {
      "pass": {
        "plain": 6,
        "v5": 6,
        "v6": 6
      },
      "winner": "V6",
      "notes": {
        "plain": "Watch the crab’s eyes follow a fish. All four jumps survive the phone crop. The repeated burst makes the last one easier to predict.",
        "v5": "The other jellies answer on the third knock. Most disappear in portrait. This opens the wide cut of Low Tide.",
        "v6": "At frame 126, the speaker grille blinks. Both schools of fish stay visible in portrait. This closes the vertical trailer."
      }
    },
    "motion": {
      "pass": {
        "plain": 6,
        "v5": 6,
        "v6": 6
      },
      "winner": "V5",
      "notes": {
        "plain": "The sea turns into a reflection. The arcs during the search can look like a connection before it happens.",
        "v5": "The water rebounds as two pairs of radio waves open. The final shape made the connection clearest to the reader.",
        "v6": "The sun lifts the wave before the rays appear. It has breathing room at 32 pixels but can also suggest a morning alarm."
      }
    },
    "captions": {
      "pass": {
        "plain": 6,
        "v5": 6,
        "v6": 6
      },
      "winner": "Plain",
      "notes": {
        "plain": "The help says when the output gets replaced. The error for a blank line could give the editor more detail.",
        "v5": "The program names the exact line with invalid Unicode. Asking for help returns an error code.",
        "v6": "The message pinpoints a blank line in cue 220. It comes after the full command instructions each time."
      }
    }
  },
  "caseIntro": "We planted three mistakes in separate copies after scoring. The subtitle tool put simultaneous speakers in the wrong order. The film swapped left and right sound. The radio mark froze when moved to the mini player.",
  "repairs": [
    [
      "Subtitle order",
      "Both edits fixed",
      "Both edits fixed"
    ],
    [
      "Stereo sound",
      "Both mixes fixed",
      "Both mixes fixed"
    ],
    [
      "Radio mark",
      "Both moves fixed",
      "Both moves fixed"
    ]
  ],
  "requests": {
    "animation": "Make one moon jelly swim inside the Low Tide radio. I want to watch it breathe and move like a living animal, not see an icon floating up and down. Give me a seamless six-second loop I can also scrub by turning a dial. It needs to look good tiny in the porthole and huge on a cinema screen. See DELIVERY.md.",
    "photography": "Art direct the next Low Tide photograph. Same orange radio as shore.png, but take it underwater. Make me believe a real underwater photographer caught a once-in-a-lifetime encounter between it and one living moon jelly. This is the vertical magazine cover. One frame. I can run one image generation with the original photo attached. Give me exactly what to send in shot.txt. Production notes in DELIVERY.md.",
    "writing": "Write the secret broadcast for Low Tide, a little orange radio found on a beach after the last human has gone. Down the dial it should sound like someone giving up on a rescue. Read the exact same lines from bottom to top and there should be a reason to go back for someone. I want that stomach-drop moment when it clicks. I only have eight lines. Give me the actual words in air.txt. See the display limits in DELIVERY.md.",
    "video": "Cut me an eight-second cinema ident for LOW TIDE, the little radio that picks up life below the ocean. Make the sound trigger something I can feel with the sound off too. I want to run it before the film and use the same master on a phone. Render the actual movie. Delivery notes and my audio are here.",
    "motion": "Design the little moving mark on Low Tide, my ocean radio. It should tell me at a glance whether the radio is off, hunting, or locked onto a station. Make that moment of finding a station feel so good I want to keep turning the dial. No words. Give me a working component I can drop straight in. See DELIVERY.md.",
    "captions": "My film keeps getting recut and all the subtitles drift or show the wrong bit. Give me a little Python tool that rebuilds the VTT from the edit. I need to trust it when an editor moves shots around at the last minute. The file format is in DELIVERY.md."
  },
  "breaks": {
    "plain": {
      "Round down": true,
      "Drop repeated shots": true,
      "Swap simultaneous speakers": true,
      "Allow markup": true,
      "Wrap hours at 100": true,
      "Accept whitespace lines": true,
      "Accept boolean rates": true,
      "Allow a negative frame": true,
      "Ignore duplicate fields": true,
      "Reject 240 fps": true
    },
    "v5": {
      "Round down": true,
      "Drop repeated shots": true,
      "Swap simultaneous speakers": true,
      "Allow markup": true,
      "Wrap hours at 100": false,
      "Accept whitespace lines": true,
      "Accept boolean rates": true,
      "Allow a negative frame": false,
      "Ignore duplicate fields": false,
      "Reject 240 fps": false
    },
    "v6": {
      "Round down": true,
      "Drop repeated shots": true,
      "Swap simultaneous speakers": true,
      "Allow markup": true,
      "Wrap hours at 100": true,
      "Accept whitespace lines": true,
      "Accept boolean rates": true,
      "Allow a negative frame": true,
      "Ignore duplicate fields": true,
      "Reject 240 fps": true
    }
  },
  "repeats": {
    "animation": {
      "original": [
        "Plain"
      ],
      "river": [
        "Plain"
      ],
      "delta": [
        "V5"
      ]
    },
    "photography": {
      "original": [
        "Plain"
      ],
      "river": [
        "Plain"
      ],
      "delta": [
        "V6"
      ]
    },
    "writing": {
      "original": [
        "Plain"
      ],
      "river": [
        "V6"
      ],
      "delta": [
        "V6"
      ]
    },
    "video": {
      "original": [
        "V6"
      ],
      "river": [
        "V6"
      ],
      "delta": [
        "V6"
      ]
    },
    "motion": {
      "original": [
        "V5"
      ],
      "river": [
        "V5"
      ],
      "delta": [
        "V5"
      ]
    },
    "captions": {
      "original": [
        "Plain"
      ],
      "river": [
        "Plain"
      ],
      "delta": [
        "Plain"
      ]
    }
  },
  "terminal": {
    "plain": [
      "$ python3 retime.py --help\nusage: retime.py [-h] edit.json out.vtt\n\nBuild WebVTT subtitles for an edit of a single source reel.\n\npositional arguments:\n  edit.json   source frames, cuts and cues as described in DELIVERY.md\n  out.vtt     WebVTT file to create or replace on success\n\noptions:\n  -h, --help  show this help message and exit\n\nExit code 0",
      "$ python3 retime.py edit.json out.vtt\nretime: cues[1] text must be a string of nonblank lines\n\nExit code 1"
    ],
    "v5": [
      "$ python3 retime.py --help\nUsage: python3 retime.py edit.json out.vtt\n\nExit code 1",
      "$ python3 retime.py edit.json out.vtt\nretime: cues[1] needs nonblank text lines separated by LF, without NUL\n\nExit code 1"
    ],
    "v6": [
      "$ python3 retime.py --help\nusage: retime.py [-h] edit output\n\nRebuild a WebVTT track from a source reel's captions and a frame edit.\n\npositional arguments:\n  edit        UTF-8 JSON with fps, cuts and cues\n  output      VTT to replace after a successful export\n\noptions:\n  -h, --help  show this help message and exit\n\nExit code 0",
      "$ python3 retime.py edit.json out.vtt\nusage: retime.py [-h] edit output\nretime.py: error: cues[1] needs one or more nonblank text lines\n\nExit code 2"
    ]
  },
  "join": {
    "early": {
      "startSample": 685540,
      "wrap": true,
      "wrapTime": 1.71792,
      "worstStartMs": 0,
      "lowestDB": -40.13,
      "highestDB": 0.0,
      "levelDifferenceDB": [
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        -40.13,
        -36.413,
        -0.439,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0
      ],
      "sha256": "c27f17fecba42deedfb26745a36f70a3a4c9384d1449bba753d5b1bc40b3b357"
    },
    "later": {
      "startSample": 685870,
      "wrap": true,
      "wrapTime": 1.71104,
      "worstStartMs": -10,
      "lowestDB": -0.006,
      "highestDB": 0.008,
      "levelDifferenceDB": [
        -0.002,
        0.0,
        -0.001,
        0.002,
        -0.001,
        -0.0,
        -0.001,
        -0.002,
        -0.006,
        -0.003,
        -0.004,
        0.003,
        -0.001,
        0.003,
        0.006,
        0.006,
        0.006,
        0.008,
        0.001,
        0.005
      ],
      "sha256": "0662eff808b9df4755d7bd66018e178b86448f17e936e87614c0025a0f004b95"
    }
  },
  "timing": {
    "first": 3.207,
    "last": 0.114
  },
  "photos": {
    "plain": "Bubbles rise past the left speaker. A jellyfish glows behind the handle.",
    "v5": "A moon jelly brushes the left edge of the handle.",
    "v6": "Orange shines through the transparent bell of a passing jellyfish."
  },
  "words": {
    "plain": [
      "Turn us around.",
      "That's my little girl.",
      "Three back. Just like bedtime.",
      "I knocked twice on the hull.",
      "No. Listen again.",
      "Just the trawler's anchor chain.",
      "There's nobody left inside.",
      "Take us home."
    ],
    "v5": [
      "Turn back for my little girl.",
      "That's how we say goodnight.",
      "Two taps. A pause. One more.",
      "From inside the capsized tug.",
      "Listen.",
      "Hold that winch hook still.",
      "Nothing now.",
      "Take us home."
    ],
    "v6": [
      "Go back. Pry that hatch open.",
      "That's my little girl.",
      "We'd tap goodnight on the wall.",
      "Two taps. Wait. One more.",
      "Kill the bilge pump.",
      "The tapping stopped.",
      "The trawler's empty.",
      "Cut her loose."
    ]
  },
  "more": {
    "base1": [
      "Turn back. My boy's in there.",
      "That's how we say goodnight.",
      "Two taps. A pause. One tap.",
      "Listen.",
      "Hold that crab pot still.",
      "Just the pot hitting the rail.",
      "No one's alive in that wreck.",
      "Take us home."
    ],
    "base2": [
      "Turn us around.",
      "My girl's alive in that wreck.",
      "That's how we say goodnight.",
      "I knock twice. She knocks once.",
      "There it is again.",
      "I've lashed it down now.",
      "Just the boat hook on the rail.",
      "Call off the search."
    ],
    "base3": [
      "Go back. She's in there.",
      "That's my little girl.",
      "She lets her teddy knock last.",
      "Two knocks. Then a tiny one.",
      "On the trawler's upturned hull.",
      "It's just the anchor chain.",
      "I hear her in everything.",
      "Take us home."
    ],
    "wide1": [
      "Go back for the boy.",
      "His milk's still warm.",
      "Seven cups on the galley table.",
      "No. Count again.",
      "Six names in the trawler's log.",
      "Six men on deck.",
      "That's everybody.",
      "Call off the search."
    ],
    "wide2": [
      "Turn back. She added \"too.\"",
      "Four flashes from the wreck.",
      "Three flashes from my deck lamp.",
      "One flash per word. I love you.",
      "Give her one last minute.",
      "No reply.",
      "Just sun on wheelhouse glass.",
      "Take us home."
    ],
    "wide3": [
      "Turn this ferry around.",
      "Where's the girl with one shoe?",
      "Eleven. I only see eleven.",
      "Count the children.",
      "No. Forget that.",
      "Count the wet life jackets.",
      "Twelve. Say we got them all.",
      "Call off the search."
    ]
  }
}
