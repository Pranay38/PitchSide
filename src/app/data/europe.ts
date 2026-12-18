export const scoringSource =
  "https://www.uefa.com/uefachampionsleague/news/02a7-2136b8f054ea-76a61b3f9d24-1000--cristiano-ronaldo-in-the-champions-league-records-stats-wh/";
export const finalsSource =
  "https://www.uefa.com/uefachampionsleague/news/028d-1aeb332cb9f3-a3b8aa15dac5-1000--champions-league-final-facts-borussia-dortmund-vs-real-m/";
export const scorers: Record<string, number[]> = {
  "Cristiano Ronaldo": [37, 56, 74, 82, 91],
  "Lionel Messi": [23, 40, 48, 61, 66],
  "Ruud van Nistelrooy": [15, 27, 34, 45, 62],
  "Karim Benzema": [14, 34, 50, 67, 88],
  "Kylian Mbappé": [15, 40, 51, 59, 79],
  "Robert Lewandowski": [16, 36, 46, 61, 77],
  "Erling Haaland": [7, 14, 25, 35, 49],
  Raúl: [22, 39, 57, 75, 97],
  "Harry Kane": [12, 24, 45, 57, 66],
};
export const timelines = [
  {
    label: "Real Madrid",
    title: "The 32 years between six and seven",
    source: finalsSource,
    events: [
      [
        "1956",
        "Reims, 4–3",
        "Madrid’s first European Cup final produced seven goals. Four of them belonged to the side that would win the next four editions too.",
      ],
      [
        "1960",
        "Frankfurt, 7–3",
        "Seven Madrid goals in one final. Five European Cups in five seasons. Imagine telling a fan then that their grandchildren might have to wait decades between wins.",
      ],
      [
        "1966",
        "Partizan, 2–1",
        "After losing finals to Benfica and Inter, Madrid had their sixth. Start the clock here.",
      ],
      [
        "1981",
        "Liverpool, 0–1",
        "Fifteen years for another shot at the cup. One Liverpool goal was enough to send Madrid home empty-handed.",
      ],
      [
        "1998",
        "Juventus, 1–0",
        "The seventh took 32 years. If you were ten when Madrid beat Partizan, you were 42 when they finally won it again.",
      ],
      [
        "2000",
        "Valencia, 3–0",
        "The eighth took two. That’s what gets lost when we read a club’s history as a list of trophies.",
      ],
    ],
  },
  {
    label: "Cristiano Ronaldo",
    title: "The long wait for goal number one",
    source: scoringSource,
    events: [
      [
        "2003",
        "A defeat in Stuttgart",
        "Manchester United lost 2–1 on Ronaldo’s Champions League debut in the competition proper.",
      ],
      [
        "2007",
        "Two against Roma",
        "United scored seven at Old Trafford. For Ronaldo, the two that mattered were his first Champions League goals.",
      ],
      [
        "2008",
        "Top of the scoring table",
        "By the end of the next campaign he was the competition’s leading scorer. Look at the change in pace once he had ten.",
      ],
      [
        "2014",
        "A season of 17 goals",
        "In 2013/14 alone he scored more than he managed across his first 37 Champions League appearances.",
      ],
      [
        "2018",
        "Six seasons at the top",
        "From 2012/13 through 2017/18, he finished top or joint top every season. The slow start is still there in the numbers.",
      ],
    ],
  },
];
export const quizzes = [
  {
    label: "European nights",
    source: finalsSource,
    questions: [
      [
        "Who scored three against Madrid in the 1960 final and still lost?",
        ["Reims", "Eintracht Frankfurt", "Inter"],
        1,
        "Madrid scored seven. The final had ten goals.",
      ],
      [
        "Madrid beat which club for European Cup number six?",
        ["Partizan", "Juventus", "Liverpool"],
        0,
        "Partizan lost 2–1 in 1966.",
      ],
      [
        "How many years separated Madrid’s sixth and seventh wins?",
        ["17", "24", "32"],
        2,
        "The wait lasted from 1966 to 1998.",
      ],
      [
        "Which club beat Madrid in the 1981 final?",
        ["Benfica", "Liverpool", "Milan"],
        1,
        "Liverpool won by a single goal.",
      ],
      [
        "Who faced Madrid in the all-Spanish final in 2000?",
        ["Valencia", "Barcelona", "Atlético"],
        0,
        "Madrid won 3–0 for their eighth European Cup.",
      ],
    ],
  },
  {
    label: "Race to fifty",
    source: scoringSource,
    questions: [
      [
        "Who reached ten Champions League goals in seven appearances?",
        ["Messi", "Kane", "Haaland"],
        2,
        "Haaland had 20 by appearance 14.",
      ],
      [
        "Which player needed 37 games for his first ten goals?",
        ["Cristiano Ronaldo", "Benzema", "Raúl"],
        0,
        "Ronaldo reached 50 by appearance 91.",
      ],
      [
        "Which pair both scored their 50th goal in game 66?",
        ["Ronaldo and Messi", "Messi and Kane", "Kane and Raúl"],
        1,
        "Kane reached ten first, but Messi caught up.",
      ],
      [
        "Who reached 50 in fewer appearances than Messi?",
        ["Benzema", "Lewandowski", "Van Nistelrooy"],
        2,
        "Van Nistelrooy needed 62, four fewer than Messi.",
      ],
      [
        "Which player reached 30 before his 30th appearance?",
        ["Haaland", "Kane", "Mbappé"],
        0,
        "Haaland reached 30 on appearance 25.",
      ],
    ],
  },
] as const;
