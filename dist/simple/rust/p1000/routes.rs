use super::{http, input, overlay::{self, Handlers}, validators};
use axum::{extract::Request, http::StatusCode, response::{IntoResponse, Response}, Router};
use serde_json::{json, Value};
use std::sync::Arc;

// 先行フックが params に注入した値は、引数なしのフックには渡さない。
#[allow(dead_code)]
static EMPTY: std::sync::LazyLock<Value> = std::sync::LazyLock::new(||
    json!({"path": {}, "query": {}, "header": {}, "cookie": {}}));

pub fn router(handlers: impl Handlers) -> Router {
    let handlers = Arc::new(handlers);
    use super::http::router as register;
    register(&[
        ("get", "/users/{id}", 0),
        ("get", "/ping", 1),
        ("get", "/json", 2),
        ("get", "/query", 3),
        ("post", "/body", 4),
        ("get", "/hooks", 5),
        ("get", "/z6", 6),
        ("get", "/z7", 7),
        ("get", "/z8", 8),
        ("get", "/z9", 9),
        ("get", "/z10", 10),
        ("get", "/z11", 11),
        ("get", "/z12", 12),
        ("get", "/z13", 13),
        ("get", "/z14", 14),
        ("get", "/z15", 15),
        ("get", "/z16", 16),
        ("get", "/z17", 17),
        ("get", "/z18", 18),
        ("get", "/z19", 19),
        ("get", "/z20", 20),
        ("get", "/z21", 21),
        ("get", "/z22", 22),
        ("get", "/z23", 23),
        ("get", "/z24", 24),
        ("get", "/z25", 25),
        ("get", "/z26", 26),
        ("get", "/z27", 27),
        ("get", "/z28", 28),
        ("get", "/z29", 29),
        ("get", "/z30", 30),
        ("get", "/z31", 31),
        ("get", "/z32", 32),
        ("get", "/z33", 33),
        ("get", "/z34", 34),
        ("get", "/z35", 35),
        ("get", "/z36", 36),
        ("get", "/z37", 37),
        ("get", "/z38", 38),
        ("get", "/z39", 39),
        ("get", "/z40", 40),
        ("get", "/z41", 41),
        ("get", "/z42", 42),
        ("get", "/z43", 43),
        ("get", "/z44", 44),
        ("get", "/z45", 45),
        ("get", "/z46", 46),
        ("get", "/z47", 47),
        ("get", "/z48", 48),
        ("get", "/z49", 49),
        ("get", "/z50", 50),
        ("get", "/z51", 51),
        ("get", "/z52", 52),
        ("get", "/z53", 53),
        ("get", "/z54", 54),
        ("get", "/z55", 55),
        ("get", "/z56", 56),
        ("get", "/z57", 57),
        ("get", "/z58", 58),
        ("get", "/z59", 59),
        ("get", "/z60", 60),
        ("get", "/z61", 61),
        ("get", "/z62", 62),
        ("get", "/z63", 63),
        ("get", "/z64", 64),
        ("get", "/z65", 65),
        ("get", "/z66", 66),
        ("get", "/z67", 67),
        ("get", "/z68", 68),
        ("get", "/z69", 69),
        ("get", "/z70", 70),
        ("get", "/z71", 71),
        ("get", "/z72", 72),
        ("get", "/z73", 73),
        ("get", "/z74", 74),
        ("get", "/z75", 75),
        ("get", "/z76", 76),
        ("get", "/z77", 77),
        ("get", "/z78", 78),
        ("get", "/z79", 79),
        ("get", "/z80", 80),
        ("get", "/z81", 81),
        ("get", "/z82", 82),
        ("get", "/z83", 83),
        ("get", "/z84", 84),
        ("get", "/z85", 85),
        ("get", "/z86", 86),
        ("get", "/z87", 87),
        ("get", "/z88", 88),
        ("get", "/z89", 89),
        ("get", "/z90", 90),
        ("get", "/z91", 91),
        ("get", "/z92", 92),
        ("get", "/z93", 93),
        ("get", "/z94", 94),
        ("get", "/z95", 95),
        ("get", "/z96", 96),
        ("get", "/z97", 97),
        ("get", "/z98", 98),
        ("get", "/z99", 99),
        ("get", "/z100", 100),
        ("get", "/z101", 101),
        ("get", "/z102", 102),
        ("get", "/z103", 103),
        ("get", "/z104", 104),
        ("get", "/z105", 105),
        ("get", "/z106", 106),
        ("get", "/z107", 107),
        ("get", "/z108", 108),
        ("get", "/z109", 109),
        ("get", "/z110", 110),
        ("get", "/z111", 111),
        ("get", "/z112", 112),
        ("get", "/z113", 113),
        ("get", "/z114", 114),
        ("get", "/z115", 115),
        ("get", "/z116", 116),
        ("get", "/z117", 117),
        ("get", "/z118", 118),
        ("get", "/z119", 119),
        ("get", "/z120", 120),
        ("get", "/z121", 121),
        ("get", "/z122", 122),
        ("get", "/z123", 123),
        ("get", "/z124", 124),
        ("get", "/z125", 125),
        ("get", "/z126", 126),
        ("get", "/z127", 127),
        ("get", "/z128", 128),
        ("get", "/z129", 129),
        ("get", "/z130", 130),
        ("get", "/z131", 131),
        ("get", "/z132", 132),
        ("get", "/z133", 133),
        ("get", "/z134", 134),
        ("get", "/z135", 135),
        ("get", "/z136", 136),
        ("get", "/z137", 137),
        ("get", "/z138", 138),
        ("get", "/z139", 139),
        ("get", "/z140", 140),
        ("get", "/z141", 141),
        ("get", "/z142", 142),
        ("get", "/z143", 143),
        ("get", "/z144", 144),
        ("get", "/z145", 145),
        ("get", "/z146", 146),
        ("get", "/z147", 147),
        ("get", "/z148", 148),
        ("get", "/z149", 149),
        ("get", "/z150", 150),
        ("get", "/z151", 151),
        ("get", "/z152", 152),
        ("get", "/z153", 153),
        ("get", "/z154", 154),
        ("get", "/z155", 155),
        ("get", "/z156", 156),
        ("get", "/z157", 157),
        ("get", "/z158", 158),
        ("get", "/z159", 159),
        ("get", "/z160", 160),
        ("get", "/z161", 161),
        ("get", "/z162", 162),
        ("get", "/z163", 163),
        ("get", "/z164", 164),
        ("get", "/z165", 165),
        ("get", "/z166", 166),
        ("get", "/z167", 167),
        ("get", "/z168", 168),
        ("get", "/z169", 169),
        ("get", "/z170", 170),
        ("get", "/z171", 171),
        ("get", "/z172", 172),
        ("get", "/z173", 173),
        ("get", "/z174", 174),
        ("get", "/z175", 175),
        ("get", "/z176", 176),
        ("get", "/z177", 177),
        ("get", "/z178", 178),
        ("get", "/z179", 179),
        ("get", "/z180", 180),
        ("get", "/z181", 181),
        ("get", "/z182", 182),
        ("get", "/z183", 183),
        ("get", "/z184", 184),
        ("get", "/z185", 185),
        ("get", "/z186", 186),
        ("get", "/z187", 187),
        ("get", "/z188", 188),
        ("get", "/z189", 189),
        ("get", "/z190", 190),
        ("get", "/z191", 191),
        ("get", "/z192", 192),
        ("get", "/z193", 193),
        ("get", "/z194", 194),
        ("get", "/z195", 195),
        ("get", "/z196", 196),
        ("get", "/z197", 197),
        ("get", "/z198", 198),
        ("get", "/z199", 199),
        ("get", "/z200", 200),
        ("get", "/z201", 201),
        ("get", "/z202", 202),
        ("get", "/z203", 203),
        ("get", "/z204", 204),
        ("get", "/z205", 205),
        ("get", "/z206", 206),
        ("get", "/z207", 207),
        ("get", "/z208", 208),
        ("get", "/z209", 209),
        ("get", "/z210", 210),
        ("get", "/z211", 211),
        ("get", "/z212", 212),
        ("get", "/z213", 213),
        ("get", "/z214", 214),
        ("get", "/z215", 215),
        ("get", "/z216", 216),
        ("get", "/z217", 217),
        ("get", "/z218", 218),
        ("get", "/z219", 219),
        ("get", "/z220", 220),
        ("get", "/z221", 221),
        ("get", "/z222", 222),
        ("get", "/z223", 223),
        ("get", "/z224", 224),
        ("get", "/z225", 225),
        ("get", "/z226", 226),
        ("get", "/z227", 227),
        ("get", "/z228", 228),
        ("get", "/z229", 229),
        ("get", "/z230", 230),
        ("get", "/z231", 231),
        ("get", "/z232", 232),
        ("get", "/z233", 233),
        ("get", "/z234", 234),
        ("get", "/z235", 235),
        ("get", "/z236", 236),
        ("get", "/z237", 237),
        ("get", "/z238", 238),
        ("get", "/z239", 239),
        ("get", "/z240", 240),
        ("get", "/z241", 241),
        ("get", "/z242", 242),
        ("get", "/z243", 243),
        ("get", "/z244", 244),
        ("get", "/z245", 245),
        ("get", "/z246", 246),
        ("get", "/z247", 247),
        ("get", "/z248", 248),
        ("get", "/z249", 249),
        ("get", "/z250", 250),
        ("get", "/z251", 251),
        ("get", "/z252", 252),
        ("get", "/z253", 253),
        ("get", "/z254", 254),
        ("get", "/z255", 255),
        ("get", "/z256", 256),
        ("get", "/z257", 257),
        ("get", "/z258", 258),
        ("get", "/z259", 259),
        ("get", "/z260", 260),
        ("get", "/z261", 261),
        ("get", "/z262", 262),
        ("get", "/z263", 263),
        ("get", "/z264", 264),
        ("get", "/z265", 265),
        ("get", "/z266", 266),
        ("get", "/z267", 267),
        ("get", "/z268", 268),
        ("get", "/z269", 269),
        ("get", "/z270", 270),
        ("get", "/z271", 271),
        ("get", "/z272", 272),
        ("get", "/z273", 273),
        ("get", "/z274", 274),
        ("get", "/z275", 275),
        ("get", "/z276", 276),
        ("get", "/z277", 277),
        ("get", "/z278", 278),
        ("get", "/z279", 279),
        ("get", "/z280", 280),
        ("get", "/z281", 281),
        ("get", "/z282", 282),
        ("get", "/z283", 283),
        ("get", "/z284", 284),
        ("get", "/z285", 285),
        ("get", "/z286", 286),
        ("get", "/z287", 287),
        ("get", "/z288", 288),
        ("get", "/z289", 289),
        ("get", "/z290", 290),
        ("get", "/z291", 291),
        ("get", "/z292", 292),
        ("get", "/z293", 293),
        ("get", "/z294", 294),
        ("get", "/z295", 295),
        ("get", "/z296", 296),
        ("get", "/z297", 297),
        ("get", "/z298", 298),
        ("get", "/z299", 299),
        ("get", "/z300", 300),
        ("get", "/z301", 301),
        ("get", "/z302", 302),
        ("get", "/z303", 303),
        ("get", "/z304", 304),
        ("get", "/z305", 305),
        ("get", "/z306", 306),
        ("get", "/z307", 307),
        ("get", "/z308", 308),
        ("get", "/z309", 309),
        ("get", "/z310", 310),
        ("get", "/z311", 311),
        ("get", "/z312", 312),
        ("get", "/z313", 313),
        ("get", "/z314", 314),
        ("get", "/z315", 315),
        ("get", "/z316", 316),
        ("get", "/z317", 317),
        ("get", "/z318", 318),
        ("get", "/z319", 319),
        ("get", "/z320", 320),
        ("get", "/z321", 321),
        ("get", "/z322", 322),
        ("get", "/z323", 323),
        ("get", "/z324", 324),
        ("get", "/z325", 325),
        ("get", "/z326", 326),
        ("get", "/z327", 327),
        ("get", "/z328", 328),
        ("get", "/z329", 329),
        ("get", "/z330", 330),
        ("get", "/z331", 331),
        ("get", "/z332", 332),
        ("get", "/z333", 333),
        ("get", "/z334", 334),
        ("get", "/z335", 335),
        ("get", "/z336", 336),
        ("get", "/z337", 337),
        ("get", "/z338", 338),
        ("get", "/z339", 339),
        ("get", "/z340", 340),
        ("get", "/z341", 341),
        ("get", "/z342", 342),
        ("get", "/z343", 343),
        ("get", "/z344", 344),
        ("get", "/z345", 345),
        ("get", "/z346", 346),
        ("get", "/z347", 347),
        ("get", "/z348", 348),
        ("get", "/z349", 349),
        ("get", "/z350", 350),
        ("get", "/z351", 351),
        ("get", "/z352", 352),
        ("get", "/z353", 353),
        ("get", "/z354", 354),
        ("get", "/z355", 355),
        ("get", "/z356", 356),
        ("get", "/z357", 357),
        ("get", "/z358", 358),
        ("get", "/z359", 359),
        ("get", "/z360", 360),
        ("get", "/z361", 361),
        ("get", "/z362", 362),
        ("get", "/z363", 363),
        ("get", "/z364", 364),
        ("get", "/z365", 365),
        ("get", "/z366", 366),
        ("get", "/z367", 367),
        ("get", "/z368", 368),
        ("get", "/z369", 369),
        ("get", "/z370", 370),
        ("get", "/z371", 371),
        ("get", "/z372", 372),
        ("get", "/z373", 373),
        ("get", "/z374", 374),
        ("get", "/z375", 375),
        ("get", "/z376", 376),
        ("get", "/z377", 377),
        ("get", "/z378", 378),
        ("get", "/z379", 379),
        ("get", "/z380", 380),
        ("get", "/z381", 381),
        ("get", "/z382", 382),
        ("get", "/z383", 383),
        ("get", "/z384", 384),
        ("get", "/z385", 385),
        ("get", "/z386", 386),
        ("get", "/z387", 387),
        ("get", "/z388", 388),
        ("get", "/z389", 389),
        ("get", "/z390", 390),
        ("get", "/z391", 391),
        ("get", "/z392", 392),
        ("get", "/z393", 393),
        ("get", "/z394", 394),
        ("get", "/z395", 395),
        ("get", "/z396", 396),
        ("get", "/z397", 397),
        ("get", "/z398", 398),
        ("get", "/z399", 399),
        ("get", "/z400", 400),
        ("get", "/z401", 401),
        ("get", "/z402", 402),
        ("get", "/z403", 403),
        ("get", "/z404", 404),
        ("get", "/z405", 405),
        ("get", "/z406", 406),
        ("get", "/z407", 407),
        ("get", "/z408", 408),
        ("get", "/z409", 409),
        ("get", "/z410", 410),
        ("get", "/z411", 411),
        ("get", "/z412", 412),
        ("get", "/z413", 413),
        ("get", "/z414", 414),
        ("get", "/z415", 415),
        ("get", "/z416", 416),
        ("get", "/z417", 417),
        ("get", "/z418", 418),
        ("get", "/z419", 419),
        ("get", "/z420", 420),
        ("get", "/z421", 421),
        ("get", "/z422", 422),
        ("get", "/z423", 423),
        ("get", "/z424", 424),
        ("get", "/z425", 425),
        ("get", "/z426", 426),
        ("get", "/z427", 427),
        ("get", "/z428", 428),
        ("get", "/z429", 429),
        ("get", "/z430", 430),
        ("get", "/z431", 431),
        ("get", "/z432", 432),
        ("get", "/z433", 433),
        ("get", "/z434", 434),
        ("get", "/z435", 435),
        ("get", "/z436", 436),
        ("get", "/z437", 437),
        ("get", "/z438", 438),
        ("get", "/z439", 439),
        ("get", "/z440", 440),
        ("get", "/z441", 441),
        ("get", "/z442", 442),
        ("get", "/z443", 443),
        ("get", "/z444", 444),
        ("get", "/z445", 445),
        ("get", "/z446", 446),
        ("get", "/z447", 447),
        ("get", "/z448", 448),
        ("get", "/z449", 449),
        ("get", "/z450", 450),
        ("get", "/z451", 451),
        ("get", "/z452", 452),
        ("get", "/z453", 453),
        ("get", "/z454", 454),
        ("get", "/z455", 455),
        ("get", "/z456", 456),
        ("get", "/z457", 457),
        ("get", "/z458", 458),
        ("get", "/z459", 459),
        ("get", "/z460", 460),
        ("get", "/z461", 461),
        ("get", "/z462", 462),
        ("get", "/z463", 463),
        ("get", "/z464", 464),
        ("get", "/z465", 465),
        ("get", "/z466", 466),
        ("get", "/z467", 467),
        ("get", "/z468", 468),
        ("get", "/z469", 469),
        ("get", "/z470", 470),
        ("get", "/z471", 471),
        ("get", "/z472", 472),
        ("get", "/z473", 473),
        ("get", "/z474", 474),
        ("get", "/z475", 475),
        ("get", "/z476", 476),
        ("get", "/z477", 477),
        ("get", "/z478", 478),
        ("get", "/z479", 479),
        ("get", "/z480", 480),
        ("get", "/z481", 481),
        ("get", "/z482", 482),
        ("get", "/z483", 483),
        ("get", "/z484", 484),
        ("get", "/z485", 485),
        ("get", "/z486", 486),
        ("get", "/z487", 487),
        ("get", "/z488", 488),
        ("get", "/z489", 489),
        ("get", "/z490", 490),
        ("get", "/z491", 491),
        ("get", "/z492", 492),
        ("get", "/z493", 493),
        ("get", "/z494", 494),
        ("get", "/z495", 495),
        ("get", "/z496", 496),
        ("get", "/z497", 497),
        ("get", "/z498", 498),
        ("get", "/z499", 499),
        ("get", "/z500", 500),
        ("get", "/z501", 501),
        ("get", "/z502", 502),
        ("get", "/z503", 503),
        ("get", "/z504", 504),
        ("get", "/z505", 505),
        ("get", "/z506", 506),
        ("get", "/z507", 507),
        ("get", "/z508", 508),
        ("get", "/z509", 509),
        ("get", "/z510", 510),
        ("get", "/z511", 511),
        ("get", "/z512", 512),
        ("get", "/z513", 513),
        ("get", "/z514", 514),
        ("get", "/z515", 515),
        ("get", "/z516", 516),
        ("get", "/z517", 517),
        ("get", "/z518", 518),
        ("get", "/z519", 519),
        ("get", "/z520", 520),
        ("get", "/z521", 521),
        ("get", "/z522", 522),
        ("get", "/z523", 523),
        ("get", "/z524", 524),
        ("get", "/z525", 525),
        ("get", "/z526", 526),
        ("get", "/z527", 527),
        ("get", "/z528", 528),
        ("get", "/z529", 529),
        ("get", "/z530", 530),
        ("get", "/z531", 531),
        ("get", "/z532", 532),
        ("get", "/z533", 533),
        ("get", "/z534", 534),
        ("get", "/z535", 535),
        ("get", "/z536", 536),
        ("get", "/z537", 537),
        ("get", "/z538", 538),
        ("get", "/z539", 539),
        ("get", "/z540", 540),
        ("get", "/z541", 541),
        ("get", "/z542", 542),
        ("get", "/z543", 543),
        ("get", "/z544", 544),
        ("get", "/z545", 545),
        ("get", "/z546", 546),
        ("get", "/z547", 547),
        ("get", "/z548", 548),
        ("get", "/z549", 549),
        ("get", "/z550", 550),
        ("get", "/z551", 551),
        ("get", "/z552", 552),
        ("get", "/z553", 553),
        ("get", "/z554", 554),
        ("get", "/z555", 555),
        ("get", "/z556", 556),
        ("get", "/z557", 557),
        ("get", "/z558", 558),
        ("get", "/z559", 559),
        ("get", "/z560", 560),
        ("get", "/z561", 561),
        ("get", "/z562", 562),
        ("get", "/z563", 563),
        ("get", "/z564", 564),
        ("get", "/z565", 565),
        ("get", "/z566", 566),
        ("get", "/z567", 567),
        ("get", "/z568", 568),
        ("get", "/z569", 569),
        ("get", "/z570", 570),
        ("get", "/z571", 571),
        ("get", "/z572", 572),
        ("get", "/z573", 573),
        ("get", "/z574", 574),
        ("get", "/z575", 575),
        ("get", "/z576", 576),
        ("get", "/z577", 577),
        ("get", "/z578", 578),
        ("get", "/z579", 579),
        ("get", "/z580", 580),
        ("get", "/z581", 581),
        ("get", "/z582", 582),
        ("get", "/z583", 583),
        ("get", "/z584", 584),
        ("get", "/z585", 585),
        ("get", "/z586", 586),
        ("get", "/z587", 587),
        ("get", "/z588", 588),
        ("get", "/z589", 589),
        ("get", "/z590", 590),
        ("get", "/z591", 591),
        ("get", "/z592", 592),
        ("get", "/z593", 593),
        ("get", "/z594", 594),
        ("get", "/z595", 595),
        ("get", "/z596", 596),
        ("get", "/z597", 597),
        ("get", "/z598", 598),
        ("get", "/z599", 599),
        ("get", "/z600", 600),
        ("get", "/z601", 601),
        ("get", "/z602", 602),
        ("get", "/z603", 603),
        ("get", "/z604", 604),
        ("get", "/z605", 605),
        ("get", "/z606", 606),
        ("get", "/z607", 607),
        ("get", "/z608", 608),
        ("get", "/z609", 609),
        ("get", "/z610", 610),
        ("get", "/z611", 611),
        ("get", "/z612", 612),
        ("get", "/z613", 613),
        ("get", "/z614", 614),
        ("get", "/z615", 615),
        ("get", "/z616", 616),
        ("get", "/z617", 617),
        ("get", "/z618", 618),
        ("get", "/z619", 619),
        ("get", "/z620", 620),
        ("get", "/z621", 621),
        ("get", "/z622", 622),
        ("get", "/z623", 623),
        ("get", "/z624", 624),
        ("get", "/z625", 625),
        ("get", "/z626", 626),
        ("get", "/z627", 627),
        ("get", "/z628", 628),
        ("get", "/z629", 629),
        ("get", "/z630", 630),
        ("get", "/z631", 631),
        ("get", "/z632", 632),
        ("get", "/z633", 633),
        ("get", "/z634", 634),
        ("get", "/z635", 635),
        ("get", "/z636", 636),
        ("get", "/z637", 637),
        ("get", "/z638", 638),
        ("get", "/z639", 639),
        ("get", "/z640", 640),
        ("get", "/z641", 641),
        ("get", "/z642", 642),
        ("get", "/z643", 643),
        ("get", "/z644", 644),
        ("get", "/z645", 645),
        ("get", "/z646", 646),
        ("get", "/z647", 647),
        ("get", "/z648", 648),
        ("get", "/z649", 649),
        ("get", "/z650", 650),
        ("get", "/z651", 651),
        ("get", "/z652", 652),
        ("get", "/z653", 653),
        ("get", "/z654", 654),
        ("get", "/z655", 655),
        ("get", "/z656", 656),
        ("get", "/z657", 657),
        ("get", "/z658", 658),
        ("get", "/z659", 659),
        ("get", "/z660", 660),
        ("get", "/z661", 661),
        ("get", "/z662", 662),
        ("get", "/z663", 663),
        ("get", "/z664", 664),
        ("get", "/z665", 665),
        ("get", "/z666", 666),
        ("get", "/z667", 667),
        ("get", "/z668", 668),
        ("get", "/z669", 669),
        ("get", "/z670", 670),
        ("get", "/z671", 671),
        ("get", "/z672", 672),
        ("get", "/z673", 673),
        ("get", "/z674", 674),
        ("get", "/z675", 675),
        ("get", "/z676", 676),
        ("get", "/z677", 677),
        ("get", "/z678", 678),
        ("get", "/z679", 679),
        ("get", "/z680", 680),
        ("get", "/z681", 681),
        ("get", "/z682", 682),
        ("get", "/z683", 683),
        ("get", "/z684", 684),
        ("get", "/z685", 685),
        ("get", "/z686", 686),
        ("get", "/z687", 687),
        ("get", "/z688", 688),
        ("get", "/z689", 689),
        ("get", "/z690", 690),
        ("get", "/z691", 691),
        ("get", "/z692", 692),
        ("get", "/z693", 693),
        ("get", "/z694", 694),
        ("get", "/z695", 695),
        ("get", "/z696", 696),
        ("get", "/z697", 697),
        ("get", "/z698", 698),
        ("get", "/z699", 699),
        ("get", "/z700", 700),
        ("get", "/z701", 701),
        ("get", "/z702", 702),
        ("get", "/z703", 703),
        ("get", "/z704", 704),
        ("get", "/z705", 705),
        ("get", "/z706", 706),
        ("get", "/z707", 707),
        ("get", "/z708", 708),
        ("get", "/z709", 709),
        ("get", "/z710", 710),
        ("get", "/z711", 711),
        ("get", "/z712", 712),
        ("get", "/z713", 713),
        ("get", "/z714", 714),
        ("get", "/z715", 715),
        ("get", "/z716", 716),
        ("get", "/z717", 717),
        ("get", "/z718", 718),
        ("get", "/z719", 719),
        ("get", "/z720", 720),
        ("get", "/z721", 721),
        ("get", "/z722", 722),
        ("get", "/z723", 723),
        ("get", "/z724", 724),
        ("get", "/z725", 725),
        ("get", "/z726", 726),
        ("get", "/z727", 727),
        ("get", "/z728", 728),
        ("get", "/z729", 729),
        ("get", "/z730", 730),
        ("get", "/z731", 731),
        ("get", "/z732", 732),
        ("get", "/z733", 733),
        ("get", "/z734", 734),
        ("get", "/z735", 735),
        ("get", "/z736", 736),
        ("get", "/z737", 737),
        ("get", "/z738", 738),
        ("get", "/z739", 739),
        ("get", "/z740", 740),
        ("get", "/z741", 741),
        ("get", "/z742", 742),
        ("get", "/z743", 743),
        ("get", "/z744", 744),
        ("get", "/z745", 745),
        ("get", "/z746", 746),
        ("get", "/z747", 747),
        ("get", "/z748", 748),
        ("get", "/z749", 749),
        ("get", "/z750", 750),
        ("get", "/z751", 751),
        ("get", "/z752", 752),
        ("get", "/z753", 753),
        ("get", "/z754", 754),
        ("get", "/z755", 755),
        ("get", "/z756", 756),
        ("get", "/z757", 757),
        ("get", "/z758", 758),
        ("get", "/z759", 759),
        ("get", "/z760", 760),
        ("get", "/z761", 761),
        ("get", "/z762", 762),
        ("get", "/z763", 763),
        ("get", "/z764", 764),
        ("get", "/z765", 765),
        ("get", "/z766", 766),
        ("get", "/z767", 767),
        ("get", "/z768", 768),
        ("get", "/z769", 769),
        ("get", "/z770", 770),
        ("get", "/z771", 771),
        ("get", "/z772", 772),
        ("get", "/z773", 773),
        ("get", "/z774", 774),
        ("get", "/z775", 775),
        ("get", "/z776", 776),
        ("get", "/z777", 777),
        ("get", "/z778", 778),
        ("get", "/z779", 779),
        ("get", "/z780", 780),
        ("get", "/z781", 781),
        ("get", "/z782", 782),
        ("get", "/z783", 783),
        ("get", "/z784", 784),
        ("get", "/z785", 785),
        ("get", "/z786", 786),
        ("get", "/z787", 787),
        ("get", "/z788", 788),
        ("get", "/z789", 789),
        ("get", "/z790", 790),
        ("get", "/z791", 791),
        ("get", "/z792", 792),
        ("get", "/z793", 793),
        ("get", "/z794", 794),
        ("get", "/z795", 795),
        ("get", "/z796", 796),
        ("get", "/z797", 797),
        ("get", "/z798", 798),
        ("get", "/z799", 799),
        ("get", "/z800", 800),
        ("get", "/z801", 801),
        ("get", "/z802", 802),
        ("get", "/z803", 803),
        ("get", "/z804", 804),
        ("get", "/z805", 805),
        ("get", "/z806", 806),
        ("get", "/z807", 807),
        ("get", "/z808", 808),
        ("get", "/z809", 809),
        ("get", "/z810", 810),
        ("get", "/z811", 811),
        ("get", "/z812", 812),
        ("get", "/z813", 813),
        ("get", "/z814", 814),
        ("get", "/z815", 815),
        ("get", "/z816", 816),
        ("get", "/z817", 817),
        ("get", "/z818", 818),
        ("get", "/z819", 819),
        ("get", "/z820", 820),
        ("get", "/z821", 821),
        ("get", "/z822", 822),
        ("get", "/z823", 823),
        ("get", "/z824", 824),
        ("get", "/z825", 825),
        ("get", "/z826", 826),
        ("get", "/z827", 827),
        ("get", "/z828", 828),
        ("get", "/z829", 829),
        ("get", "/z830", 830),
        ("get", "/z831", 831),
        ("get", "/z832", 832),
        ("get", "/z833", 833),
        ("get", "/z834", 834),
        ("get", "/z835", 835),
        ("get", "/z836", 836),
        ("get", "/z837", 837),
        ("get", "/z838", 838),
        ("get", "/z839", 839),
        ("get", "/z840", 840),
        ("get", "/z841", 841),
        ("get", "/z842", 842),
        ("get", "/z843", 843),
        ("get", "/z844", 844),
        ("get", "/z845", 845),
        ("get", "/z846", 846),
        ("get", "/z847", 847),
        ("get", "/z848", 848),
        ("get", "/z849", 849),
        ("get", "/z850", 850),
        ("get", "/z851", 851),
        ("get", "/z852", 852),
        ("get", "/z853", 853),
        ("get", "/z854", 854),
        ("get", "/z855", 855),
        ("get", "/z856", 856),
        ("get", "/z857", 857),
        ("get", "/z858", 858),
        ("get", "/z859", 859),
        ("get", "/z860", 860),
        ("get", "/z861", 861),
        ("get", "/z862", 862),
        ("get", "/z863", 863),
        ("get", "/z864", 864),
        ("get", "/z865", 865),
        ("get", "/z866", 866),
        ("get", "/z867", 867),
        ("get", "/z868", 868),
        ("get", "/z869", 869),
        ("get", "/z870", 870),
        ("get", "/z871", 871),
        ("get", "/z872", 872),
        ("get", "/z873", 873),
        ("get", "/z874", 874),
        ("get", "/z875", 875),
        ("get", "/z876", 876),
        ("get", "/z877", 877),
        ("get", "/z878", 878),
        ("get", "/z879", 879),
        ("get", "/z880", 880),
        ("get", "/z881", 881),
        ("get", "/z882", 882),
        ("get", "/z883", 883),
        ("get", "/z884", 884),
        ("get", "/z885", 885),
        ("get", "/z886", 886),
        ("get", "/z887", 887),
        ("get", "/z888", 888),
        ("get", "/z889", 889),
        ("get", "/z890", 890),
        ("get", "/z891", 891),
        ("get", "/z892", 892),
        ("get", "/z893", 893),
        ("get", "/z894", 894),
        ("get", "/z895", 895),
        ("get", "/z896", 896),
        ("get", "/z897", 897),
        ("get", "/z898", 898),
        ("get", "/z899", 899),
        ("get", "/z900", 900),
        ("get", "/z901", 901),
        ("get", "/z902", 902),
        ("get", "/z903", 903),
        ("get", "/z904", 904),
        ("get", "/z905", 905),
        ("get", "/z906", 906),
        ("get", "/z907", 907),
        ("get", "/z908", 908),
        ("get", "/z909", 909),
        ("get", "/z910", 910),
        ("get", "/z911", 911),
        ("get", "/z912", 912),
        ("get", "/z913", 913),
        ("get", "/z914", 914),
        ("get", "/z915", 915),
        ("get", "/z916", 916),
        ("get", "/z917", 917),
        ("get", "/z918", 918),
        ("get", "/z919", 919),
        ("get", "/z920", 920),
        ("get", "/z921", 921),
        ("get", "/z922", 922),
        ("get", "/z923", 923),
        ("get", "/z924", 924),
        ("get", "/z925", 925),
        ("get", "/z926", 926),
        ("get", "/z927", 927),
        ("get", "/z928", 928),
        ("get", "/z929", 929),
        ("get", "/z930", 930),
        ("get", "/z931", 931),
        ("get", "/z932", 932),
        ("get", "/z933", 933),
        ("get", "/z934", 934),
        ("get", "/z935", 935),
        ("get", "/z936", 936),
        ("get", "/z937", 937),
        ("get", "/z938", 938),
        ("get", "/z939", 939),
        ("get", "/z940", 940),
        ("get", "/z941", 941),
        ("get", "/z942", 942),
        ("get", "/z943", 943),
        ("get", "/z944", 944),
        ("get", "/z945", 945),
        ("get", "/z946", 946),
        ("get", "/z947", 947),
        ("get", "/z948", 948),
        ("get", "/z949", 949),
        ("get", "/z950", 950),
        ("get", "/z951", 951),
        ("get", "/z952", 952),
        ("get", "/z953", 953),
        ("get", "/z954", 954),
        ("get", "/z955", 955),
        ("get", "/z956", 956),
        ("get", "/z957", 957),
        ("get", "/z958", 958),
        ("get", "/z959", 959),
        ("get", "/z960", 960),
        ("get", "/z961", 961),
        ("get", "/z962", 962),
        ("get", "/z963", 963),
        ("get", "/z964", 964),
        ("get", "/z965", 965),
        ("get", "/z966", 966),
        ("get", "/z967", 967),
        ("get", "/z968", 968),
        ("get", "/z969", 969),
        ("get", "/z970", 970),
        ("get", "/z971", 971),
        ("get", "/z972", 972),
        ("get", "/z973", 973),
        ("get", "/z974", 974),
        ("get", "/z975", 975),
        ("get", "/z976", 976),
        ("get", "/z977", 977),
        ("get", "/z978", 978),
        ("get", "/z979", 979),
        ("get", "/z980", 980),
        ("get", "/z981", 981),
        ("get", "/z982", 982),
        ("get", "/z983", 983),
        ("get", "/z984", 984),
        ("get", "/z985", 985),
        ("get", "/z986", 986),
        ("get", "/z987", 987),
        ("get", "/z988", 988),
        ("get", "/z989", 989),
        ("get", "/z990", 990),
        ("get", "/z991", 991),
        ("get", "/z992", 992),
        ("get", "/z993", 993),
        ("get", "/z994", 994),
        ("get", "/z995", 995),
        ("get", "/z996", 996),
        ("get", "/z997", 997),
        ("get", "/z998", 998),
        ("get", "/z999", 999),
    ], move |id, path, req| {
        let handlers = handlers.clone();
        async move {
            dispatch(handlers.as_ref(), id, path, req).await.unwrap_or_else(|res| res)
        }
    })
}

async fn dispatch(handlers: &impl Handlers, id: usize, path: Value, req: Request)
    -> Result<Response, Response>
{
    match id {
        0 => operation_0(handlers, path, req).await,
        1 => operation_1(handlers, path, req).await,
        2 => operation_2(handlers, path, req).await,
        3 => operation_3(handlers, path, req).await,
        4 => operation_4(handlers, path, req).await,
        5 => operation_5(handlers, path, req).await,
        6 => operation_6(handlers, path, req).await,
        7 => operation_7(handlers, path, req).await,
        8 => operation_8(handlers, path, req).await,
        9 => operation_9(handlers, path, req).await,
        10 => operation_10(handlers, path, req).await,
        11 => operation_11(handlers, path, req).await,
        12 => operation_12(handlers, path, req).await,
        13 => operation_13(handlers, path, req).await,
        14 => operation_14(handlers, path, req).await,
        15 => operation_15(handlers, path, req).await,
        16 => operation_16(handlers, path, req).await,
        17 => operation_17(handlers, path, req).await,
        18 => operation_18(handlers, path, req).await,
        19 => operation_19(handlers, path, req).await,
        20 => operation_20(handlers, path, req).await,
        21 => operation_21(handlers, path, req).await,
        22 => operation_22(handlers, path, req).await,
        23 => operation_23(handlers, path, req).await,
        24 => operation_24(handlers, path, req).await,
        25 => operation_25(handlers, path, req).await,
        26 => operation_26(handlers, path, req).await,
        27 => operation_27(handlers, path, req).await,
        28 => operation_28(handlers, path, req).await,
        29 => operation_29(handlers, path, req).await,
        30 => operation_30(handlers, path, req).await,
        31 => operation_31(handlers, path, req).await,
        32 => operation_32(handlers, path, req).await,
        33 => operation_33(handlers, path, req).await,
        34 => operation_34(handlers, path, req).await,
        35 => operation_35(handlers, path, req).await,
        36 => operation_36(handlers, path, req).await,
        37 => operation_37(handlers, path, req).await,
        38 => operation_38(handlers, path, req).await,
        39 => operation_39(handlers, path, req).await,
        40 => operation_40(handlers, path, req).await,
        41 => operation_41(handlers, path, req).await,
        42 => operation_42(handlers, path, req).await,
        43 => operation_43(handlers, path, req).await,
        44 => operation_44(handlers, path, req).await,
        45 => operation_45(handlers, path, req).await,
        46 => operation_46(handlers, path, req).await,
        47 => operation_47(handlers, path, req).await,
        48 => operation_48(handlers, path, req).await,
        49 => operation_49(handlers, path, req).await,
        50 => operation_50(handlers, path, req).await,
        51 => operation_51(handlers, path, req).await,
        52 => operation_52(handlers, path, req).await,
        53 => operation_53(handlers, path, req).await,
        54 => operation_54(handlers, path, req).await,
        55 => operation_55(handlers, path, req).await,
        56 => operation_56(handlers, path, req).await,
        57 => operation_57(handlers, path, req).await,
        58 => operation_58(handlers, path, req).await,
        59 => operation_59(handlers, path, req).await,
        60 => operation_60(handlers, path, req).await,
        61 => operation_61(handlers, path, req).await,
        62 => operation_62(handlers, path, req).await,
        63 => operation_63(handlers, path, req).await,
        64 => operation_64(handlers, path, req).await,
        65 => operation_65(handlers, path, req).await,
        66 => operation_66(handlers, path, req).await,
        67 => operation_67(handlers, path, req).await,
        68 => operation_68(handlers, path, req).await,
        69 => operation_69(handlers, path, req).await,
        70 => operation_70(handlers, path, req).await,
        71 => operation_71(handlers, path, req).await,
        72 => operation_72(handlers, path, req).await,
        73 => operation_73(handlers, path, req).await,
        74 => operation_74(handlers, path, req).await,
        75 => operation_75(handlers, path, req).await,
        76 => operation_76(handlers, path, req).await,
        77 => operation_77(handlers, path, req).await,
        78 => operation_78(handlers, path, req).await,
        79 => operation_79(handlers, path, req).await,
        80 => operation_80(handlers, path, req).await,
        81 => operation_81(handlers, path, req).await,
        82 => operation_82(handlers, path, req).await,
        83 => operation_83(handlers, path, req).await,
        84 => operation_84(handlers, path, req).await,
        85 => operation_85(handlers, path, req).await,
        86 => operation_86(handlers, path, req).await,
        87 => operation_87(handlers, path, req).await,
        88 => operation_88(handlers, path, req).await,
        89 => operation_89(handlers, path, req).await,
        90 => operation_90(handlers, path, req).await,
        91 => operation_91(handlers, path, req).await,
        92 => operation_92(handlers, path, req).await,
        93 => operation_93(handlers, path, req).await,
        94 => operation_94(handlers, path, req).await,
        95 => operation_95(handlers, path, req).await,
        96 => operation_96(handlers, path, req).await,
        97 => operation_97(handlers, path, req).await,
        98 => operation_98(handlers, path, req).await,
        99 => operation_99(handlers, path, req).await,
        100 => operation_100(handlers, path, req).await,
        101 => operation_101(handlers, path, req).await,
        102 => operation_102(handlers, path, req).await,
        103 => operation_103(handlers, path, req).await,
        104 => operation_104(handlers, path, req).await,
        105 => operation_105(handlers, path, req).await,
        106 => operation_106(handlers, path, req).await,
        107 => operation_107(handlers, path, req).await,
        108 => operation_108(handlers, path, req).await,
        109 => operation_109(handlers, path, req).await,
        110 => operation_110(handlers, path, req).await,
        111 => operation_111(handlers, path, req).await,
        112 => operation_112(handlers, path, req).await,
        113 => operation_113(handlers, path, req).await,
        114 => operation_114(handlers, path, req).await,
        115 => operation_115(handlers, path, req).await,
        116 => operation_116(handlers, path, req).await,
        117 => operation_117(handlers, path, req).await,
        118 => operation_118(handlers, path, req).await,
        119 => operation_119(handlers, path, req).await,
        120 => operation_120(handlers, path, req).await,
        121 => operation_121(handlers, path, req).await,
        122 => operation_122(handlers, path, req).await,
        123 => operation_123(handlers, path, req).await,
        124 => operation_124(handlers, path, req).await,
        125 => operation_125(handlers, path, req).await,
        126 => operation_126(handlers, path, req).await,
        127 => operation_127(handlers, path, req).await,
        128 => operation_128(handlers, path, req).await,
        129 => operation_129(handlers, path, req).await,
        130 => operation_130(handlers, path, req).await,
        131 => operation_131(handlers, path, req).await,
        132 => operation_132(handlers, path, req).await,
        133 => operation_133(handlers, path, req).await,
        134 => operation_134(handlers, path, req).await,
        135 => operation_135(handlers, path, req).await,
        136 => operation_136(handlers, path, req).await,
        137 => operation_137(handlers, path, req).await,
        138 => operation_138(handlers, path, req).await,
        139 => operation_139(handlers, path, req).await,
        140 => operation_140(handlers, path, req).await,
        141 => operation_141(handlers, path, req).await,
        142 => operation_142(handlers, path, req).await,
        143 => operation_143(handlers, path, req).await,
        144 => operation_144(handlers, path, req).await,
        145 => operation_145(handlers, path, req).await,
        146 => operation_146(handlers, path, req).await,
        147 => operation_147(handlers, path, req).await,
        148 => operation_148(handlers, path, req).await,
        149 => operation_149(handlers, path, req).await,
        150 => operation_150(handlers, path, req).await,
        151 => operation_151(handlers, path, req).await,
        152 => operation_152(handlers, path, req).await,
        153 => operation_153(handlers, path, req).await,
        154 => operation_154(handlers, path, req).await,
        155 => operation_155(handlers, path, req).await,
        156 => operation_156(handlers, path, req).await,
        157 => operation_157(handlers, path, req).await,
        158 => operation_158(handlers, path, req).await,
        159 => operation_159(handlers, path, req).await,
        160 => operation_160(handlers, path, req).await,
        161 => operation_161(handlers, path, req).await,
        162 => operation_162(handlers, path, req).await,
        163 => operation_163(handlers, path, req).await,
        164 => operation_164(handlers, path, req).await,
        165 => operation_165(handlers, path, req).await,
        166 => operation_166(handlers, path, req).await,
        167 => operation_167(handlers, path, req).await,
        168 => operation_168(handlers, path, req).await,
        169 => operation_169(handlers, path, req).await,
        170 => operation_170(handlers, path, req).await,
        171 => operation_171(handlers, path, req).await,
        172 => operation_172(handlers, path, req).await,
        173 => operation_173(handlers, path, req).await,
        174 => operation_174(handlers, path, req).await,
        175 => operation_175(handlers, path, req).await,
        176 => operation_176(handlers, path, req).await,
        177 => operation_177(handlers, path, req).await,
        178 => operation_178(handlers, path, req).await,
        179 => operation_179(handlers, path, req).await,
        180 => operation_180(handlers, path, req).await,
        181 => operation_181(handlers, path, req).await,
        182 => operation_182(handlers, path, req).await,
        183 => operation_183(handlers, path, req).await,
        184 => operation_184(handlers, path, req).await,
        185 => operation_185(handlers, path, req).await,
        186 => operation_186(handlers, path, req).await,
        187 => operation_187(handlers, path, req).await,
        188 => operation_188(handlers, path, req).await,
        189 => operation_189(handlers, path, req).await,
        190 => operation_190(handlers, path, req).await,
        191 => operation_191(handlers, path, req).await,
        192 => operation_192(handlers, path, req).await,
        193 => operation_193(handlers, path, req).await,
        194 => operation_194(handlers, path, req).await,
        195 => operation_195(handlers, path, req).await,
        196 => operation_196(handlers, path, req).await,
        197 => operation_197(handlers, path, req).await,
        198 => operation_198(handlers, path, req).await,
        199 => operation_199(handlers, path, req).await,
        200 => operation_200(handlers, path, req).await,
        201 => operation_201(handlers, path, req).await,
        202 => operation_202(handlers, path, req).await,
        203 => operation_203(handlers, path, req).await,
        204 => operation_204(handlers, path, req).await,
        205 => operation_205(handlers, path, req).await,
        206 => operation_206(handlers, path, req).await,
        207 => operation_207(handlers, path, req).await,
        208 => operation_208(handlers, path, req).await,
        209 => operation_209(handlers, path, req).await,
        210 => operation_210(handlers, path, req).await,
        211 => operation_211(handlers, path, req).await,
        212 => operation_212(handlers, path, req).await,
        213 => operation_213(handlers, path, req).await,
        214 => operation_214(handlers, path, req).await,
        215 => operation_215(handlers, path, req).await,
        216 => operation_216(handlers, path, req).await,
        217 => operation_217(handlers, path, req).await,
        218 => operation_218(handlers, path, req).await,
        219 => operation_219(handlers, path, req).await,
        220 => operation_220(handlers, path, req).await,
        221 => operation_221(handlers, path, req).await,
        222 => operation_222(handlers, path, req).await,
        223 => operation_223(handlers, path, req).await,
        224 => operation_224(handlers, path, req).await,
        225 => operation_225(handlers, path, req).await,
        226 => operation_226(handlers, path, req).await,
        227 => operation_227(handlers, path, req).await,
        228 => operation_228(handlers, path, req).await,
        229 => operation_229(handlers, path, req).await,
        230 => operation_230(handlers, path, req).await,
        231 => operation_231(handlers, path, req).await,
        232 => operation_232(handlers, path, req).await,
        233 => operation_233(handlers, path, req).await,
        234 => operation_234(handlers, path, req).await,
        235 => operation_235(handlers, path, req).await,
        236 => operation_236(handlers, path, req).await,
        237 => operation_237(handlers, path, req).await,
        238 => operation_238(handlers, path, req).await,
        239 => operation_239(handlers, path, req).await,
        240 => operation_240(handlers, path, req).await,
        241 => operation_241(handlers, path, req).await,
        242 => operation_242(handlers, path, req).await,
        243 => operation_243(handlers, path, req).await,
        244 => operation_244(handlers, path, req).await,
        245 => operation_245(handlers, path, req).await,
        246 => operation_246(handlers, path, req).await,
        247 => operation_247(handlers, path, req).await,
        248 => operation_248(handlers, path, req).await,
        249 => operation_249(handlers, path, req).await,
        250 => operation_250(handlers, path, req).await,
        251 => operation_251(handlers, path, req).await,
        252 => operation_252(handlers, path, req).await,
        253 => operation_253(handlers, path, req).await,
        254 => operation_254(handlers, path, req).await,
        255 => operation_255(handlers, path, req).await,
        256 => operation_256(handlers, path, req).await,
        257 => operation_257(handlers, path, req).await,
        258 => operation_258(handlers, path, req).await,
        259 => operation_259(handlers, path, req).await,
        260 => operation_260(handlers, path, req).await,
        261 => operation_261(handlers, path, req).await,
        262 => operation_262(handlers, path, req).await,
        263 => operation_263(handlers, path, req).await,
        264 => operation_264(handlers, path, req).await,
        265 => operation_265(handlers, path, req).await,
        266 => operation_266(handlers, path, req).await,
        267 => operation_267(handlers, path, req).await,
        268 => operation_268(handlers, path, req).await,
        269 => operation_269(handlers, path, req).await,
        270 => operation_270(handlers, path, req).await,
        271 => operation_271(handlers, path, req).await,
        272 => operation_272(handlers, path, req).await,
        273 => operation_273(handlers, path, req).await,
        274 => operation_274(handlers, path, req).await,
        275 => operation_275(handlers, path, req).await,
        276 => operation_276(handlers, path, req).await,
        277 => operation_277(handlers, path, req).await,
        278 => operation_278(handlers, path, req).await,
        279 => operation_279(handlers, path, req).await,
        280 => operation_280(handlers, path, req).await,
        281 => operation_281(handlers, path, req).await,
        282 => operation_282(handlers, path, req).await,
        283 => operation_283(handlers, path, req).await,
        284 => operation_284(handlers, path, req).await,
        285 => operation_285(handlers, path, req).await,
        286 => operation_286(handlers, path, req).await,
        287 => operation_287(handlers, path, req).await,
        288 => operation_288(handlers, path, req).await,
        289 => operation_289(handlers, path, req).await,
        290 => operation_290(handlers, path, req).await,
        291 => operation_291(handlers, path, req).await,
        292 => operation_292(handlers, path, req).await,
        293 => operation_293(handlers, path, req).await,
        294 => operation_294(handlers, path, req).await,
        295 => operation_295(handlers, path, req).await,
        296 => operation_296(handlers, path, req).await,
        297 => operation_297(handlers, path, req).await,
        298 => operation_298(handlers, path, req).await,
        299 => operation_299(handlers, path, req).await,
        300 => operation_300(handlers, path, req).await,
        301 => operation_301(handlers, path, req).await,
        302 => operation_302(handlers, path, req).await,
        303 => operation_303(handlers, path, req).await,
        304 => operation_304(handlers, path, req).await,
        305 => operation_305(handlers, path, req).await,
        306 => operation_306(handlers, path, req).await,
        307 => operation_307(handlers, path, req).await,
        308 => operation_308(handlers, path, req).await,
        309 => operation_309(handlers, path, req).await,
        310 => operation_310(handlers, path, req).await,
        311 => operation_311(handlers, path, req).await,
        312 => operation_312(handlers, path, req).await,
        313 => operation_313(handlers, path, req).await,
        314 => operation_314(handlers, path, req).await,
        315 => operation_315(handlers, path, req).await,
        316 => operation_316(handlers, path, req).await,
        317 => operation_317(handlers, path, req).await,
        318 => operation_318(handlers, path, req).await,
        319 => operation_319(handlers, path, req).await,
        320 => operation_320(handlers, path, req).await,
        321 => operation_321(handlers, path, req).await,
        322 => operation_322(handlers, path, req).await,
        323 => operation_323(handlers, path, req).await,
        324 => operation_324(handlers, path, req).await,
        325 => operation_325(handlers, path, req).await,
        326 => operation_326(handlers, path, req).await,
        327 => operation_327(handlers, path, req).await,
        328 => operation_328(handlers, path, req).await,
        329 => operation_329(handlers, path, req).await,
        330 => operation_330(handlers, path, req).await,
        331 => operation_331(handlers, path, req).await,
        332 => operation_332(handlers, path, req).await,
        333 => operation_333(handlers, path, req).await,
        334 => operation_334(handlers, path, req).await,
        335 => operation_335(handlers, path, req).await,
        336 => operation_336(handlers, path, req).await,
        337 => operation_337(handlers, path, req).await,
        338 => operation_338(handlers, path, req).await,
        339 => operation_339(handlers, path, req).await,
        340 => operation_340(handlers, path, req).await,
        341 => operation_341(handlers, path, req).await,
        342 => operation_342(handlers, path, req).await,
        343 => operation_343(handlers, path, req).await,
        344 => operation_344(handlers, path, req).await,
        345 => operation_345(handlers, path, req).await,
        346 => operation_346(handlers, path, req).await,
        347 => operation_347(handlers, path, req).await,
        348 => operation_348(handlers, path, req).await,
        349 => operation_349(handlers, path, req).await,
        350 => operation_350(handlers, path, req).await,
        351 => operation_351(handlers, path, req).await,
        352 => operation_352(handlers, path, req).await,
        353 => operation_353(handlers, path, req).await,
        354 => operation_354(handlers, path, req).await,
        355 => operation_355(handlers, path, req).await,
        356 => operation_356(handlers, path, req).await,
        357 => operation_357(handlers, path, req).await,
        358 => operation_358(handlers, path, req).await,
        359 => operation_359(handlers, path, req).await,
        360 => operation_360(handlers, path, req).await,
        361 => operation_361(handlers, path, req).await,
        362 => operation_362(handlers, path, req).await,
        363 => operation_363(handlers, path, req).await,
        364 => operation_364(handlers, path, req).await,
        365 => operation_365(handlers, path, req).await,
        366 => operation_366(handlers, path, req).await,
        367 => operation_367(handlers, path, req).await,
        368 => operation_368(handlers, path, req).await,
        369 => operation_369(handlers, path, req).await,
        370 => operation_370(handlers, path, req).await,
        371 => operation_371(handlers, path, req).await,
        372 => operation_372(handlers, path, req).await,
        373 => operation_373(handlers, path, req).await,
        374 => operation_374(handlers, path, req).await,
        375 => operation_375(handlers, path, req).await,
        376 => operation_376(handlers, path, req).await,
        377 => operation_377(handlers, path, req).await,
        378 => operation_378(handlers, path, req).await,
        379 => operation_379(handlers, path, req).await,
        380 => operation_380(handlers, path, req).await,
        381 => operation_381(handlers, path, req).await,
        382 => operation_382(handlers, path, req).await,
        383 => operation_383(handlers, path, req).await,
        384 => operation_384(handlers, path, req).await,
        385 => operation_385(handlers, path, req).await,
        386 => operation_386(handlers, path, req).await,
        387 => operation_387(handlers, path, req).await,
        388 => operation_388(handlers, path, req).await,
        389 => operation_389(handlers, path, req).await,
        390 => operation_390(handlers, path, req).await,
        391 => operation_391(handlers, path, req).await,
        392 => operation_392(handlers, path, req).await,
        393 => operation_393(handlers, path, req).await,
        394 => operation_394(handlers, path, req).await,
        395 => operation_395(handlers, path, req).await,
        396 => operation_396(handlers, path, req).await,
        397 => operation_397(handlers, path, req).await,
        398 => operation_398(handlers, path, req).await,
        399 => operation_399(handlers, path, req).await,
        400 => operation_400(handlers, path, req).await,
        401 => operation_401(handlers, path, req).await,
        402 => operation_402(handlers, path, req).await,
        403 => operation_403(handlers, path, req).await,
        404 => operation_404(handlers, path, req).await,
        405 => operation_405(handlers, path, req).await,
        406 => operation_406(handlers, path, req).await,
        407 => operation_407(handlers, path, req).await,
        408 => operation_408(handlers, path, req).await,
        409 => operation_409(handlers, path, req).await,
        410 => operation_410(handlers, path, req).await,
        411 => operation_411(handlers, path, req).await,
        412 => operation_412(handlers, path, req).await,
        413 => operation_413(handlers, path, req).await,
        414 => operation_414(handlers, path, req).await,
        415 => operation_415(handlers, path, req).await,
        416 => operation_416(handlers, path, req).await,
        417 => operation_417(handlers, path, req).await,
        418 => operation_418(handlers, path, req).await,
        419 => operation_419(handlers, path, req).await,
        420 => operation_420(handlers, path, req).await,
        421 => operation_421(handlers, path, req).await,
        422 => operation_422(handlers, path, req).await,
        423 => operation_423(handlers, path, req).await,
        424 => operation_424(handlers, path, req).await,
        425 => operation_425(handlers, path, req).await,
        426 => operation_426(handlers, path, req).await,
        427 => operation_427(handlers, path, req).await,
        428 => operation_428(handlers, path, req).await,
        429 => operation_429(handlers, path, req).await,
        430 => operation_430(handlers, path, req).await,
        431 => operation_431(handlers, path, req).await,
        432 => operation_432(handlers, path, req).await,
        433 => operation_433(handlers, path, req).await,
        434 => operation_434(handlers, path, req).await,
        435 => operation_435(handlers, path, req).await,
        436 => operation_436(handlers, path, req).await,
        437 => operation_437(handlers, path, req).await,
        438 => operation_438(handlers, path, req).await,
        439 => operation_439(handlers, path, req).await,
        440 => operation_440(handlers, path, req).await,
        441 => operation_441(handlers, path, req).await,
        442 => operation_442(handlers, path, req).await,
        443 => operation_443(handlers, path, req).await,
        444 => operation_444(handlers, path, req).await,
        445 => operation_445(handlers, path, req).await,
        446 => operation_446(handlers, path, req).await,
        447 => operation_447(handlers, path, req).await,
        448 => operation_448(handlers, path, req).await,
        449 => operation_449(handlers, path, req).await,
        450 => operation_450(handlers, path, req).await,
        451 => operation_451(handlers, path, req).await,
        452 => operation_452(handlers, path, req).await,
        453 => operation_453(handlers, path, req).await,
        454 => operation_454(handlers, path, req).await,
        455 => operation_455(handlers, path, req).await,
        456 => operation_456(handlers, path, req).await,
        457 => operation_457(handlers, path, req).await,
        458 => operation_458(handlers, path, req).await,
        459 => operation_459(handlers, path, req).await,
        460 => operation_460(handlers, path, req).await,
        461 => operation_461(handlers, path, req).await,
        462 => operation_462(handlers, path, req).await,
        463 => operation_463(handlers, path, req).await,
        464 => operation_464(handlers, path, req).await,
        465 => operation_465(handlers, path, req).await,
        466 => operation_466(handlers, path, req).await,
        467 => operation_467(handlers, path, req).await,
        468 => operation_468(handlers, path, req).await,
        469 => operation_469(handlers, path, req).await,
        470 => operation_470(handlers, path, req).await,
        471 => operation_471(handlers, path, req).await,
        472 => operation_472(handlers, path, req).await,
        473 => operation_473(handlers, path, req).await,
        474 => operation_474(handlers, path, req).await,
        475 => operation_475(handlers, path, req).await,
        476 => operation_476(handlers, path, req).await,
        477 => operation_477(handlers, path, req).await,
        478 => operation_478(handlers, path, req).await,
        479 => operation_479(handlers, path, req).await,
        480 => operation_480(handlers, path, req).await,
        481 => operation_481(handlers, path, req).await,
        482 => operation_482(handlers, path, req).await,
        483 => operation_483(handlers, path, req).await,
        484 => operation_484(handlers, path, req).await,
        485 => operation_485(handlers, path, req).await,
        486 => operation_486(handlers, path, req).await,
        487 => operation_487(handlers, path, req).await,
        488 => operation_488(handlers, path, req).await,
        489 => operation_489(handlers, path, req).await,
        490 => operation_490(handlers, path, req).await,
        491 => operation_491(handlers, path, req).await,
        492 => operation_492(handlers, path, req).await,
        493 => operation_493(handlers, path, req).await,
        494 => operation_494(handlers, path, req).await,
        495 => operation_495(handlers, path, req).await,
        496 => operation_496(handlers, path, req).await,
        497 => operation_497(handlers, path, req).await,
        498 => operation_498(handlers, path, req).await,
        499 => operation_499(handlers, path, req).await,
        500 => operation_500(handlers, path, req).await,
        501 => operation_501(handlers, path, req).await,
        502 => operation_502(handlers, path, req).await,
        503 => operation_503(handlers, path, req).await,
        504 => operation_504(handlers, path, req).await,
        505 => operation_505(handlers, path, req).await,
        506 => operation_506(handlers, path, req).await,
        507 => operation_507(handlers, path, req).await,
        508 => operation_508(handlers, path, req).await,
        509 => operation_509(handlers, path, req).await,
        510 => operation_510(handlers, path, req).await,
        511 => operation_511(handlers, path, req).await,
        512 => operation_512(handlers, path, req).await,
        513 => operation_513(handlers, path, req).await,
        514 => operation_514(handlers, path, req).await,
        515 => operation_515(handlers, path, req).await,
        516 => operation_516(handlers, path, req).await,
        517 => operation_517(handlers, path, req).await,
        518 => operation_518(handlers, path, req).await,
        519 => operation_519(handlers, path, req).await,
        520 => operation_520(handlers, path, req).await,
        521 => operation_521(handlers, path, req).await,
        522 => operation_522(handlers, path, req).await,
        523 => operation_523(handlers, path, req).await,
        524 => operation_524(handlers, path, req).await,
        525 => operation_525(handlers, path, req).await,
        526 => operation_526(handlers, path, req).await,
        527 => operation_527(handlers, path, req).await,
        528 => operation_528(handlers, path, req).await,
        529 => operation_529(handlers, path, req).await,
        530 => operation_530(handlers, path, req).await,
        531 => operation_531(handlers, path, req).await,
        532 => operation_532(handlers, path, req).await,
        533 => operation_533(handlers, path, req).await,
        534 => operation_534(handlers, path, req).await,
        535 => operation_535(handlers, path, req).await,
        536 => operation_536(handlers, path, req).await,
        537 => operation_537(handlers, path, req).await,
        538 => operation_538(handlers, path, req).await,
        539 => operation_539(handlers, path, req).await,
        540 => operation_540(handlers, path, req).await,
        541 => operation_541(handlers, path, req).await,
        542 => operation_542(handlers, path, req).await,
        543 => operation_543(handlers, path, req).await,
        544 => operation_544(handlers, path, req).await,
        545 => operation_545(handlers, path, req).await,
        546 => operation_546(handlers, path, req).await,
        547 => operation_547(handlers, path, req).await,
        548 => operation_548(handlers, path, req).await,
        549 => operation_549(handlers, path, req).await,
        550 => operation_550(handlers, path, req).await,
        551 => operation_551(handlers, path, req).await,
        552 => operation_552(handlers, path, req).await,
        553 => operation_553(handlers, path, req).await,
        554 => operation_554(handlers, path, req).await,
        555 => operation_555(handlers, path, req).await,
        556 => operation_556(handlers, path, req).await,
        557 => operation_557(handlers, path, req).await,
        558 => operation_558(handlers, path, req).await,
        559 => operation_559(handlers, path, req).await,
        560 => operation_560(handlers, path, req).await,
        561 => operation_561(handlers, path, req).await,
        562 => operation_562(handlers, path, req).await,
        563 => operation_563(handlers, path, req).await,
        564 => operation_564(handlers, path, req).await,
        565 => operation_565(handlers, path, req).await,
        566 => operation_566(handlers, path, req).await,
        567 => operation_567(handlers, path, req).await,
        568 => operation_568(handlers, path, req).await,
        569 => operation_569(handlers, path, req).await,
        570 => operation_570(handlers, path, req).await,
        571 => operation_571(handlers, path, req).await,
        572 => operation_572(handlers, path, req).await,
        573 => operation_573(handlers, path, req).await,
        574 => operation_574(handlers, path, req).await,
        575 => operation_575(handlers, path, req).await,
        576 => operation_576(handlers, path, req).await,
        577 => operation_577(handlers, path, req).await,
        578 => operation_578(handlers, path, req).await,
        579 => operation_579(handlers, path, req).await,
        580 => operation_580(handlers, path, req).await,
        581 => operation_581(handlers, path, req).await,
        582 => operation_582(handlers, path, req).await,
        583 => operation_583(handlers, path, req).await,
        584 => operation_584(handlers, path, req).await,
        585 => operation_585(handlers, path, req).await,
        586 => operation_586(handlers, path, req).await,
        587 => operation_587(handlers, path, req).await,
        588 => operation_588(handlers, path, req).await,
        589 => operation_589(handlers, path, req).await,
        590 => operation_590(handlers, path, req).await,
        591 => operation_591(handlers, path, req).await,
        592 => operation_592(handlers, path, req).await,
        593 => operation_593(handlers, path, req).await,
        594 => operation_594(handlers, path, req).await,
        595 => operation_595(handlers, path, req).await,
        596 => operation_596(handlers, path, req).await,
        597 => operation_597(handlers, path, req).await,
        598 => operation_598(handlers, path, req).await,
        599 => operation_599(handlers, path, req).await,
        600 => operation_600(handlers, path, req).await,
        601 => operation_601(handlers, path, req).await,
        602 => operation_602(handlers, path, req).await,
        603 => operation_603(handlers, path, req).await,
        604 => operation_604(handlers, path, req).await,
        605 => operation_605(handlers, path, req).await,
        606 => operation_606(handlers, path, req).await,
        607 => operation_607(handlers, path, req).await,
        608 => operation_608(handlers, path, req).await,
        609 => operation_609(handlers, path, req).await,
        610 => operation_610(handlers, path, req).await,
        611 => operation_611(handlers, path, req).await,
        612 => operation_612(handlers, path, req).await,
        613 => operation_613(handlers, path, req).await,
        614 => operation_614(handlers, path, req).await,
        615 => operation_615(handlers, path, req).await,
        616 => operation_616(handlers, path, req).await,
        617 => operation_617(handlers, path, req).await,
        618 => operation_618(handlers, path, req).await,
        619 => operation_619(handlers, path, req).await,
        620 => operation_620(handlers, path, req).await,
        621 => operation_621(handlers, path, req).await,
        622 => operation_622(handlers, path, req).await,
        623 => operation_623(handlers, path, req).await,
        624 => operation_624(handlers, path, req).await,
        625 => operation_625(handlers, path, req).await,
        626 => operation_626(handlers, path, req).await,
        627 => operation_627(handlers, path, req).await,
        628 => operation_628(handlers, path, req).await,
        629 => operation_629(handlers, path, req).await,
        630 => operation_630(handlers, path, req).await,
        631 => operation_631(handlers, path, req).await,
        632 => operation_632(handlers, path, req).await,
        633 => operation_633(handlers, path, req).await,
        634 => operation_634(handlers, path, req).await,
        635 => operation_635(handlers, path, req).await,
        636 => operation_636(handlers, path, req).await,
        637 => operation_637(handlers, path, req).await,
        638 => operation_638(handlers, path, req).await,
        639 => operation_639(handlers, path, req).await,
        640 => operation_640(handlers, path, req).await,
        641 => operation_641(handlers, path, req).await,
        642 => operation_642(handlers, path, req).await,
        643 => operation_643(handlers, path, req).await,
        644 => operation_644(handlers, path, req).await,
        645 => operation_645(handlers, path, req).await,
        646 => operation_646(handlers, path, req).await,
        647 => operation_647(handlers, path, req).await,
        648 => operation_648(handlers, path, req).await,
        649 => operation_649(handlers, path, req).await,
        650 => operation_650(handlers, path, req).await,
        651 => operation_651(handlers, path, req).await,
        652 => operation_652(handlers, path, req).await,
        653 => operation_653(handlers, path, req).await,
        654 => operation_654(handlers, path, req).await,
        655 => operation_655(handlers, path, req).await,
        656 => operation_656(handlers, path, req).await,
        657 => operation_657(handlers, path, req).await,
        658 => operation_658(handlers, path, req).await,
        659 => operation_659(handlers, path, req).await,
        660 => operation_660(handlers, path, req).await,
        661 => operation_661(handlers, path, req).await,
        662 => operation_662(handlers, path, req).await,
        663 => operation_663(handlers, path, req).await,
        664 => operation_664(handlers, path, req).await,
        665 => operation_665(handlers, path, req).await,
        666 => operation_666(handlers, path, req).await,
        667 => operation_667(handlers, path, req).await,
        668 => operation_668(handlers, path, req).await,
        669 => operation_669(handlers, path, req).await,
        670 => operation_670(handlers, path, req).await,
        671 => operation_671(handlers, path, req).await,
        672 => operation_672(handlers, path, req).await,
        673 => operation_673(handlers, path, req).await,
        674 => operation_674(handlers, path, req).await,
        675 => operation_675(handlers, path, req).await,
        676 => operation_676(handlers, path, req).await,
        677 => operation_677(handlers, path, req).await,
        678 => operation_678(handlers, path, req).await,
        679 => operation_679(handlers, path, req).await,
        680 => operation_680(handlers, path, req).await,
        681 => operation_681(handlers, path, req).await,
        682 => operation_682(handlers, path, req).await,
        683 => operation_683(handlers, path, req).await,
        684 => operation_684(handlers, path, req).await,
        685 => operation_685(handlers, path, req).await,
        686 => operation_686(handlers, path, req).await,
        687 => operation_687(handlers, path, req).await,
        688 => operation_688(handlers, path, req).await,
        689 => operation_689(handlers, path, req).await,
        690 => operation_690(handlers, path, req).await,
        691 => operation_691(handlers, path, req).await,
        692 => operation_692(handlers, path, req).await,
        693 => operation_693(handlers, path, req).await,
        694 => operation_694(handlers, path, req).await,
        695 => operation_695(handlers, path, req).await,
        696 => operation_696(handlers, path, req).await,
        697 => operation_697(handlers, path, req).await,
        698 => operation_698(handlers, path, req).await,
        699 => operation_699(handlers, path, req).await,
        700 => operation_700(handlers, path, req).await,
        701 => operation_701(handlers, path, req).await,
        702 => operation_702(handlers, path, req).await,
        703 => operation_703(handlers, path, req).await,
        704 => operation_704(handlers, path, req).await,
        705 => operation_705(handlers, path, req).await,
        706 => operation_706(handlers, path, req).await,
        707 => operation_707(handlers, path, req).await,
        708 => operation_708(handlers, path, req).await,
        709 => operation_709(handlers, path, req).await,
        710 => operation_710(handlers, path, req).await,
        711 => operation_711(handlers, path, req).await,
        712 => operation_712(handlers, path, req).await,
        713 => operation_713(handlers, path, req).await,
        714 => operation_714(handlers, path, req).await,
        715 => operation_715(handlers, path, req).await,
        716 => operation_716(handlers, path, req).await,
        717 => operation_717(handlers, path, req).await,
        718 => operation_718(handlers, path, req).await,
        719 => operation_719(handlers, path, req).await,
        720 => operation_720(handlers, path, req).await,
        721 => operation_721(handlers, path, req).await,
        722 => operation_722(handlers, path, req).await,
        723 => operation_723(handlers, path, req).await,
        724 => operation_724(handlers, path, req).await,
        725 => operation_725(handlers, path, req).await,
        726 => operation_726(handlers, path, req).await,
        727 => operation_727(handlers, path, req).await,
        728 => operation_728(handlers, path, req).await,
        729 => operation_729(handlers, path, req).await,
        730 => operation_730(handlers, path, req).await,
        731 => operation_731(handlers, path, req).await,
        732 => operation_732(handlers, path, req).await,
        733 => operation_733(handlers, path, req).await,
        734 => operation_734(handlers, path, req).await,
        735 => operation_735(handlers, path, req).await,
        736 => operation_736(handlers, path, req).await,
        737 => operation_737(handlers, path, req).await,
        738 => operation_738(handlers, path, req).await,
        739 => operation_739(handlers, path, req).await,
        740 => operation_740(handlers, path, req).await,
        741 => operation_741(handlers, path, req).await,
        742 => operation_742(handlers, path, req).await,
        743 => operation_743(handlers, path, req).await,
        744 => operation_744(handlers, path, req).await,
        745 => operation_745(handlers, path, req).await,
        746 => operation_746(handlers, path, req).await,
        747 => operation_747(handlers, path, req).await,
        748 => operation_748(handlers, path, req).await,
        749 => operation_749(handlers, path, req).await,
        750 => operation_750(handlers, path, req).await,
        751 => operation_751(handlers, path, req).await,
        752 => operation_752(handlers, path, req).await,
        753 => operation_753(handlers, path, req).await,
        754 => operation_754(handlers, path, req).await,
        755 => operation_755(handlers, path, req).await,
        756 => operation_756(handlers, path, req).await,
        757 => operation_757(handlers, path, req).await,
        758 => operation_758(handlers, path, req).await,
        759 => operation_759(handlers, path, req).await,
        760 => operation_760(handlers, path, req).await,
        761 => operation_761(handlers, path, req).await,
        762 => operation_762(handlers, path, req).await,
        763 => operation_763(handlers, path, req).await,
        764 => operation_764(handlers, path, req).await,
        765 => operation_765(handlers, path, req).await,
        766 => operation_766(handlers, path, req).await,
        767 => operation_767(handlers, path, req).await,
        768 => operation_768(handlers, path, req).await,
        769 => operation_769(handlers, path, req).await,
        770 => operation_770(handlers, path, req).await,
        771 => operation_771(handlers, path, req).await,
        772 => operation_772(handlers, path, req).await,
        773 => operation_773(handlers, path, req).await,
        774 => operation_774(handlers, path, req).await,
        775 => operation_775(handlers, path, req).await,
        776 => operation_776(handlers, path, req).await,
        777 => operation_777(handlers, path, req).await,
        778 => operation_778(handlers, path, req).await,
        779 => operation_779(handlers, path, req).await,
        780 => operation_780(handlers, path, req).await,
        781 => operation_781(handlers, path, req).await,
        782 => operation_782(handlers, path, req).await,
        783 => operation_783(handlers, path, req).await,
        784 => operation_784(handlers, path, req).await,
        785 => operation_785(handlers, path, req).await,
        786 => operation_786(handlers, path, req).await,
        787 => operation_787(handlers, path, req).await,
        788 => operation_788(handlers, path, req).await,
        789 => operation_789(handlers, path, req).await,
        790 => operation_790(handlers, path, req).await,
        791 => operation_791(handlers, path, req).await,
        792 => operation_792(handlers, path, req).await,
        793 => operation_793(handlers, path, req).await,
        794 => operation_794(handlers, path, req).await,
        795 => operation_795(handlers, path, req).await,
        796 => operation_796(handlers, path, req).await,
        797 => operation_797(handlers, path, req).await,
        798 => operation_798(handlers, path, req).await,
        799 => operation_799(handlers, path, req).await,
        800 => operation_800(handlers, path, req).await,
        801 => operation_801(handlers, path, req).await,
        802 => operation_802(handlers, path, req).await,
        803 => operation_803(handlers, path, req).await,
        804 => operation_804(handlers, path, req).await,
        805 => operation_805(handlers, path, req).await,
        806 => operation_806(handlers, path, req).await,
        807 => operation_807(handlers, path, req).await,
        808 => operation_808(handlers, path, req).await,
        809 => operation_809(handlers, path, req).await,
        810 => operation_810(handlers, path, req).await,
        811 => operation_811(handlers, path, req).await,
        812 => operation_812(handlers, path, req).await,
        813 => operation_813(handlers, path, req).await,
        814 => operation_814(handlers, path, req).await,
        815 => operation_815(handlers, path, req).await,
        816 => operation_816(handlers, path, req).await,
        817 => operation_817(handlers, path, req).await,
        818 => operation_818(handlers, path, req).await,
        819 => operation_819(handlers, path, req).await,
        820 => operation_820(handlers, path, req).await,
        821 => operation_821(handlers, path, req).await,
        822 => operation_822(handlers, path, req).await,
        823 => operation_823(handlers, path, req).await,
        824 => operation_824(handlers, path, req).await,
        825 => operation_825(handlers, path, req).await,
        826 => operation_826(handlers, path, req).await,
        827 => operation_827(handlers, path, req).await,
        828 => operation_828(handlers, path, req).await,
        829 => operation_829(handlers, path, req).await,
        830 => operation_830(handlers, path, req).await,
        831 => operation_831(handlers, path, req).await,
        832 => operation_832(handlers, path, req).await,
        833 => operation_833(handlers, path, req).await,
        834 => operation_834(handlers, path, req).await,
        835 => operation_835(handlers, path, req).await,
        836 => operation_836(handlers, path, req).await,
        837 => operation_837(handlers, path, req).await,
        838 => operation_838(handlers, path, req).await,
        839 => operation_839(handlers, path, req).await,
        840 => operation_840(handlers, path, req).await,
        841 => operation_841(handlers, path, req).await,
        842 => operation_842(handlers, path, req).await,
        843 => operation_843(handlers, path, req).await,
        844 => operation_844(handlers, path, req).await,
        845 => operation_845(handlers, path, req).await,
        846 => operation_846(handlers, path, req).await,
        847 => operation_847(handlers, path, req).await,
        848 => operation_848(handlers, path, req).await,
        849 => operation_849(handlers, path, req).await,
        850 => operation_850(handlers, path, req).await,
        851 => operation_851(handlers, path, req).await,
        852 => operation_852(handlers, path, req).await,
        853 => operation_853(handlers, path, req).await,
        854 => operation_854(handlers, path, req).await,
        855 => operation_855(handlers, path, req).await,
        856 => operation_856(handlers, path, req).await,
        857 => operation_857(handlers, path, req).await,
        858 => operation_858(handlers, path, req).await,
        859 => operation_859(handlers, path, req).await,
        860 => operation_860(handlers, path, req).await,
        861 => operation_861(handlers, path, req).await,
        862 => operation_862(handlers, path, req).await,
        863 => operation_863(handlers, path, req).await,
        864 => operation_864(handlers, path, req).await,
        865 => operation_865(handlers, path, req).await,
        866 => operation_866(handlers, path, req).await,
        867 => operation_867(handlers, path, req).await,
        868 => operation_868(handlers, path, req).await,
        869 => operation_869(handlers, path, req).await,
        870 => operation_870(handlers, path, req).await,
        871 => operation_871(handlers, path, req).await,
        872 => operation_872(handlers, path, req).await,
        873 => operation_873(handlers, path, req).await,
        874 => operation_874(handlers, path, req).await,
        875 => operation_875(handlers, path, req).await,
        876 => operation_876(handlers, path, req).await,
        877 => operation_877(handlers, path, req).await,
        878 => operation_878(handlers, path, req).await,
        879 => operation_879(handlers, path, req).await,
        880 => operation_880(handlers, path, req).await,
        881 => operation_881(handlers, path, req).await,
        882 => operation_882(handlers, path, req).await,
        883 => operation_883(handlers, path, req).await,
        884 => operation_884(handlers, path, req).await,
        885 => operation_885(handlers, path, req).await,
        886 => operation_886(handlers, path, req).await,
        887 => operation_887(handlers, path, req).await,
        888 => operation_888(handlers, path, req).await,
        889 => operation_889(handlers, path, req).await,
        890 => operation_890(handlers, path, req).await,
        891 => operation_891(handlers, path, req).await,
        892 => operation_892(handlers, path, req).await,
        893 => operation_893(handlers, path, req).await,
        894 => operation_894(handlers, path, req).await,
        895 => operation_895(handlers, path, req).await,
        896 => operation_896(handlers, path, req).await,
        897 => operation_897(handlers, path, req).await,
        898 => operation_898(handlers, path, req).await,
        899 => operation_899(handlers, path, req).await,
        900 => operation_900(handlers, path, req).await,
        901 => operation_901(handlers, path, req).await,
        902 => operation_902(handlers, path, req).await,
        903 => operation_903(handlers, path, req).await,
        904 => operation_904(handlers, path, req).await,
        905 => operation_905(handlers, path, req).await,
        906 => operation_906(handlers, path, req).await,
        907 => operation_907(handlers, path, req).await,
        908 => operation_908(handlers, path, req).await,
        909 => operation_909(handlers, path, req).await,
        910 => operation_910(handlers, path, req).await,
        911 => operation_911(handlers, path, req).await,
        912 => operation_912(handlers, path, req).await,
        913 => operation_913(handlers, path, req).await,
        914 => operation_914(handlers, path, req).await,
        915 => operation_915(handlers, path, req).await,
        916 => operation_916(handlers, path, req).await,
        917 => operation_917(handlers, path, req).await,
        918 => operation_918(handlers, path, req).await,
        919 => operation_919(handlers, path, req).await,
        920 => operation_920(handlers, path, req).await,
        921 => operation_921(handlers, path, req).await,
        922 => operation_922(handlers, path, req).await,
        923 => operation_923(handlers, path, req).await,
        924 => operation_924(handlers, path, req).await,
        925 => operation_925(handlers, path, req).await,
        926 => operation_926(handlers, path, req).await,
        927 => operation_927(handlers, path, req).await,
        928 => operation_928(handlers, path, req).await,
        929 => operation_929(handlers, path, req).await,
        930 => operation_930(handlers, path, req).await,
        931 => operation_931(handlers, path, req).await,
        932 => operation_932(handlers, path, req).await,
        933 => operation_933(handlers, path, req).await,
        934 => operation_934(handlers, path, req).await,
        935 => operation_935(handlers, path, req).await,
        936 => operation_936(handlers, path, req).await,
        937 => operation_937(handlers, path, req).await,
        938 => operation_938(handlers, path, req).await,
        939 => operation_939(handlers, path, req).await,
        940 => operation_940(handlers, path, req).await,
        941 => operation_941(handlers, path, req).await,
        942 => operation_942(handlers, path, req).await,
        943 => operation_943(handlers, path, req).await,
        944 => operation_944(handlers, path, req).await,
        945 => operation_945(handlers, path, req).await,
        946 => operation_946(handlers, path, req).await,
        947 => operation_947(handlers, path, req).await,
        948 => operation_948(handlers, path, req).await,
        949 => operation_949(handlers, path, req).await,
        950 => operation_950(handlers, path, req).await,
        951 => operation_951(handlers, path, req).await,
        952 => operation_952(handlers, path, req).await,
        953 => operation_953(handlers, path, req).await,
        954 => operation_954(handlers, path, req).await,
        955 => operation_955(handlers, path, req).await,
        956 => operation_956(handlers, path, req).await,
        957 => operation_957(handlers, path, req).await,
        958 => operation_958(handlers, path, req).await,
        959 => operation_959(handlers, path, req).await,
        960 => operation_960(handlers, path, req).await,
        961 => operation_961(handlers, path, req).await,
        962 => operation_962(handlers, path, req).await,
        963 => operation_963(handlers, path, req).await,
        964 => operation_964(handlers, path, req).await,
        965 => operation_965(handlers, path, req).await,
        966 => operation_966(handlers, path, req).await,
        967 => operation_967(handlers, path, req).await,
        968 => operation_968(handlers, path, req).await,
        969 => operation_969(handlers, path, req).await,
        970 => operation_970(handlers, path, req).await,
        971 => operation_971(handlers, path, req).await,
        972 => operation_972(handlers, path, req).await,
        973 => operation_973(handlers, path, req).await,
        974 => operation_974(handlers, path, req).await,
        975 => operation_975(handlers, path, req).await,
        976 => operation_976(handlers, path, req).await,
        977 => operation_977(handlers, path, req).await,
        978 => operation_978(handlers, path, req).await,
        979 => operation_979(handlers, path, req).await,
        980 => operation_980(handlers, path, req).await,
        981 => operation_981(handlers, path, req).await,
        982 => operation_982(handlers, path, req).await,
        983 => operation_983(handlers, path, req).await,
        984 => operation_984(handlers, path, req).await,
        985 => operation_985(handlers, path, req).await,
        986 => operation_986(handlers, path, req).await,
        987 => operation_987(handlers, path, req).await,
        988 => operation_988(handlers, path, req).await,
        989 => operation_989(handlers, path, req).await,
        990 => operation_990(handlers, path, req).await,
        991 => operation_991(handlers, path, req).await,
        992 => operation_992(handlers, path, req).await,
        993 => operation_993(handlers, path, req).await,
        994 => operation_994(handlers, path, req).await,
        995 => operation_995(handlers, path, req).await,
        996 => operation_996(handlers, path, req).await,
        997 => operation_997(handlers, path, req).await,
        998 => operation_998(handlers, path, req).await,
        999 => operation_999(handlers, path, req).await,
        _ => unreachable!(),
    }
}

#[allow(unused_variables, unused_mut)]
async fn operation_0(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "users";
        if let Some(text) = path.get("id").and_then(Value::as_str) {
            params["path"]["id"] = input::coerce_number(text);
        }
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    validators::validate_request(op, &params, body.as_ref(), media.as_deref())
        .map_err(|_| StatusCode::BAD_REQUEST.into_response())?;
    Ok(handlers.service(op, "A", "users", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_1(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "ping";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "ping", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_2(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "json";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "json", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_3(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "query";
        let mut query_0 = http::QueryValues::default();
        let mut query_1 = http::QueryValues::default();
        if let Some(query) = req.uri().query() {
            for (key, value) in form_urlencoded::parse(query.as_bytes()) {
                match key.as_ref() {
                    "n" => query_0.push(value),
                    "sort" => query_1.push(value),
                    _ => (),
                }
            }
        }
        let value = query_0.convert(input::param_1);
        if let Some(value) = value {
            params["query"]["n"] = value;
        }
        let value = query_1.convert(input::param_2);
        if let Some(value) = value {
            params["query"]["sort"] = value;
        }
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    validators::validate_request(op, &params, body.as_ref(), media.as_deref())
        .map_err(|_| StatusCode::BAD_REQUEST.into_response())?;
    Ok(handlers.service(op, "A", "query", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_4(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "body";
    let content_type = req.headers().get("content-type").cloned();
    let body = http::json_body(req).await.map_err(|status| status.into_response())?;
    let media = input::body_media(body.is_some(), content_type.as_ref().and_then(|v| v.to_str().ok())).media;
    validators::validate_request(op, &params, body.as_ref(), media.as_deref())
        .map_err(|_| StatusCode::BAD_REQUEST.into_response())?;
    Ok(handlers.service(op, "A", "body", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_5(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "hooks";
    {
        overlay::apply_0(handlers, op, &EMPTY).await?;
    }
    {
        overlay::apply_1(handlers, op, &EMPTY).await?;
    }
    {
        overlay::apply_2(handlers, op, &EMPTY).await?;
    }
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "hooks", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_6(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z6";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z6", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_7(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z7";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z7", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_8(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z8";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z8", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_9(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z9";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z9", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_10(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z10";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z10", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_11(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z11";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z11", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_12(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z12";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z12", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_13(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z13";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z13", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_14(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z14";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z14", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_15(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z15";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z15", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_16(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z16";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z16", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_17(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z17";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z17", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_18(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z18";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z18", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_19(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z19";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z19", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_20(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z20";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z20", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_21(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z21";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z21", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_22(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z22";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z22", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_23(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z23";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z23", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_24(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z24";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z24", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_25(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z25";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z25", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_26(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z26";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z26", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_27(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z27";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z27", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_28(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z28";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z28", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_29(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z29";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z29", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_30(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z30";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z30", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_31(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z31";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z31", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_32(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z32";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z32", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_33(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z33";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z33", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_34(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z34";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z34", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_35(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z35";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z35", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_36(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z36";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z36", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_37(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z37";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z37", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_38(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z38";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z38", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_39(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z39";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z39", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_40(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z40";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z40", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_41(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z41";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z41", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_42(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z42";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z42", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_43(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z43";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z43", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_44(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z44";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z44", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_45(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z45";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z45", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_46(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z46";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z46", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_47(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z47";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z47", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_48(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z48";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z48", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_49(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z49";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z49", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_50(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z50";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z50", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_51(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z51";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z51", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_52(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z52";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z52", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_53(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z53";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z53", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_54(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z54";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z54", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_55(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z55";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z55", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_56(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z56";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z56", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_57(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z57";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z57", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_58(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z58";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z58", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_59(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z59";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z59", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_60(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z60";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z60", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_61(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z61";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z61", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_62(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z62";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z62", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_63(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z63";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z63", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_64(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z64";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z64", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_65(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z65";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z65", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_66(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z66";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z66", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_67(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z67";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z67", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_68(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z68";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z68", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_69(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z69";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z69", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_70(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z70";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z70", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_71(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z71";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z71", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_72(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z72";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z72", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_73(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z73";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z73", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_74(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z74";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z74", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_75(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z75";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z75", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_76(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z76";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z76", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_77(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z77";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z77", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_78(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z78";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z78", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_79(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z79";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z79", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_80(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z80";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z80", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_81(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z81";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z81", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_82(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z82";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z82", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_83(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z83";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z83", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_84(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z84";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z84", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_85(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z85";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z85", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_86(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z86";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z86", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_87(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z87";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z87", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_88(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z88";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z88", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_89(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z89";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z89", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_90(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z90";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z90", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_91(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z91";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z91", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_92(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z92";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z92", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_93(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z93";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z93", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_94(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z94";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z94", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_95(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z95";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z95", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_96(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z96";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z96", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_97(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z97";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z97", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_98(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z98";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z98", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_99(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z99";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z99", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_100(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z100";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z100", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_101(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z101";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z101", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_102(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z102";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z102", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_103(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z103";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z103", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_104(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z104";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z104", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_105(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z105";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z105", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_106(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z106";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z106", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_107(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z107";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z107", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_108(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z108";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z108", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_109(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z109";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z109", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_110(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z110";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z110", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_111(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z111";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z111", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_112(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z112";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z112", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_113(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z113";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z113", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_114(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z114";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z114", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_115(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z115";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z115", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_116(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z116";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z116", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_117(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z117";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z117", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_118(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z118";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z118", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_119(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z119";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z119", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_120(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z120";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z120", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_121(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z121";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z121", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_122(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z122";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z122", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_123(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z123";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z123", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_124(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z124";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z124", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_125(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z125";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z125", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_126(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z126";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z126", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_127(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z127";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z127", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_128(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z128";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z128", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_129(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z129";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z129", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_130(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z130";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z130", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_131(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z131";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z131", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_132(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z132";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z132", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_133(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z133";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z133", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_134(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z134";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z134", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_135(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z135";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z135", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_136(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z136";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z136", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_137(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z137";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z137", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_138(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z138";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z138", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_139(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z139";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z139", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_140(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z140";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z140", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_141(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z141";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z141", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_142(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z142";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z142", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_143(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z143";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z143", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_144(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z144";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z144", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_145(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z145";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z145", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_146(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z146";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z146", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_147(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z147";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z147", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_148(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z148";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z148", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_149(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z149";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z149", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_150(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z150";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z150", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_151(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z151";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z151", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_152(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z152";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z152", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_153(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z153";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z153", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_154(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z154";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z154", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_155(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z155";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z155", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_156(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z156";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z156", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_157(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z157";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z157", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_158(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z158";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z158", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_159(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z159";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z159", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_160(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z160";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z160", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_161(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z161";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z161", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_162(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z162";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z162", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_163(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z163";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z163", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_164(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z164";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z164", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_165(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z165";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z165", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_166(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z166";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z166", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_167(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z167";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z167", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_168(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z168";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z168", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_169(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z169";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z169", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_170(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z170";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z170", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_171(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z171";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z171", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_172(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z172";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z172", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_173(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z173";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z173", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_174(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z174";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z174", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_175(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z175";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z175", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_176(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z176";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z176", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_177(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z177";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z177", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_178(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z178";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z178", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_179(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z179";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z179", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_180(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z180";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z180", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_181(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z181";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z181", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_182(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z182";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z182", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_183(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z183";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z183", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_184(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z184";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z184", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_185(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z185";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z185", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_186(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z186";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z186", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_187(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z187";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z187", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_188(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z188";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z188", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_189(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z189";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z189", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_190(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z190";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z190", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_191(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z191";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z191", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_192(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z192";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z192", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_193(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z193";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z193", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_194(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z194";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z194", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_195(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z195";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z195", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_196(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z196";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z196", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_197(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z197";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z197", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_198(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z198";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z198", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_199(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z199";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z199", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_200(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z200";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z200", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_201(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z201";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z201", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_202(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z202";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z202", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_203(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z203";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z203", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_204(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z204";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z204", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_205(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z205";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z205", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_206(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z206";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z206", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_207(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z207";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z207", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_208(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z208";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z208", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_209(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z209";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z209", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_210(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z210";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z210", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_211(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z211";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z211", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_212(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z212";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z212", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_213(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z213";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z213", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_214(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z214";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z214", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_215(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z215";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z215", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_216(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z216";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z216", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_217(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z217";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z217", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_218(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z218";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z218", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_219(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z219";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z219", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_220(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z220";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z220", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_221(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z221";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z221", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_222(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z222";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z222", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_223(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z223";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z223", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_224(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z224";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z224", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_225(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z225";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z225", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_226(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z226";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z226", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_227(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z227";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z227", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_228(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z228";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z228", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_229(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z229";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z229", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_230(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z230";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z230", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_231(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z231";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z231", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_232(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z232";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z232", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_233(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z233";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z233", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_234(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z234";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z234", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_235(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z235";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z235", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_236(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z236";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z236", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_237(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z237";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z237", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_238(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z238";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z238", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_239(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z239";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z239", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_240(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z240";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z240", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_241(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z241";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z241", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_242(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z242";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z242", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_243(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z243";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z243", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_244(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z244";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z244", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_245(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z245";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z245", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_246(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z246";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z246", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_247(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z247";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z247", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_248(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z248";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z248", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_249(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z249";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z249", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_250(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z250";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z250", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_251(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z251";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z251", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_252(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z252";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z252", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_253(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z253";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z253", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_254(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z254";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z254", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_255(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z255";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z255", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_256(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z256";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z256", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_257(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z257";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z257", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_258(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z258";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z258", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_259(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z259";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z259", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_260(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z260";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z260", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_261(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z261";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z261", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_262(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z262";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z262", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_263(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z263";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z263", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_264(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z264";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z264", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_265(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z265";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z265", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_266(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z266";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z266", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_267(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z267";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z267", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_268(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z268";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z268", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_269(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z269";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z269", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_270(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z270";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z270", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_271(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z271";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z271", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_272(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z272";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z272", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_273(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z273";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z273", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_274(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z274";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z274", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_275(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z275";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z275", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_276(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z276";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z276", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_277(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z277";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z277", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_278(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z278";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z278", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_279(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z279";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z279", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_280(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z280";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z280", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_281(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z281";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z281", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_282(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z282";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z282", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_283(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z283";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z283", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_284(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z284";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z284", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_285(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z285";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z285", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_286(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z286";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z286", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_287(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z287";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z287", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_288(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z288";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z288", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_289(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z289";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z289", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_290(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z290";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z290", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_291(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z291";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z291", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_292(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z292";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z292", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_293(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z293";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z293", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_294(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z294";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z294", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_295(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z295";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z295", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_296(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z296";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z296", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_297(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z297";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z297", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_298(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z298";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z298", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_299(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z299";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z299", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_300(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z300";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z300", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_301(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z301";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z301", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_302(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z302";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z302", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_303(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z303";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z303", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_304(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z304";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z304", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_305(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z305";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z305", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_306(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z306";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z306", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_307(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z307";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z307", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_308(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z308";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z308", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_309(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z309";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z309", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_310(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z310";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z310", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_311(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z311";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z311", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_312(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z312";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z312", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_313(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z313";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z313", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_314(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z314";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z314", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_315(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z315";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z315", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_316(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z316";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z316", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_317(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z317";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z317", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_318(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z318";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z318", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_319(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z319";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z319", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_320(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z320";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z320", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_321(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z321";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z321", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_322(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z322";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z322", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_323(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z323";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z323", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_324(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z324";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z324", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_325(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z325";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z325", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_326(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z326";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z326", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_327(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z327";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z327", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_328(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z328";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z328", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_329(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z329";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z329", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_330(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z330";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z330", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_331(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z331";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z331", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_332(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z332";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z332", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_333(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z333";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z333", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_334(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z334";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z334", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_335(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z335";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z335", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_336(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z336";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z336", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_337(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z337";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z337", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_338(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z338";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z338", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_339(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z339";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z339", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_340(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z340";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z340", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_341(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z341";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z341", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_342(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z342";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z342", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_343(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z343";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z343", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_344(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z344";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z344", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_345(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z345";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z345", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_346(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z346";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z346", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_347(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z347";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z347", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_348(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z348";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z348", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_349(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z349";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z349", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_350(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z350";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z350", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_351(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z351";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z351", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_352(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z352";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z352", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_353(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z353";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z353", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_354(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z354";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z354", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_355(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z355";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z355", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_356(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z356";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z356", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_357(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z357";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z357", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_358(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z358";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z358", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_359(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z359";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z359", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_360(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z360";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z360", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_361(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z361";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z361", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_362(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z362";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z362", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_363(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z363";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z363", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_364(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z364";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z364", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_365(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z365";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z365", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_366(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z366";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z366", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_367(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z367";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z367", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_368(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z368";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z368", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_369(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z369";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z369", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_370(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z370";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z370", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_371(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z371";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z371", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_372(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z372";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z372", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_373(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z373";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z373", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_374(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z374";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z374", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_375(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z375";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z375", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_376(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z376";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z376", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_377(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z377";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z377", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_378(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z378";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z378", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_379(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z379";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z379", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_380(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z380";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z380", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_381(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z381";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z381", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_382(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z382";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z382", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_383(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z383";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z383", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_384(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z384";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z384", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_385(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z385";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z385", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_386(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z386";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z386", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_387(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z387";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z387", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_388(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z388";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z388", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_389(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z389";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z389", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_390(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z390";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z390", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_391(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z391";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z391", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_392(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z392";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z392", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_393(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z393";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z393", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_394(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z394";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z394", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_395(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z395";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z395", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_396(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z396";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z396", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_397(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z397";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z397", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_398(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z398";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z398", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_399(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z399";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z399", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_400(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z400";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z400", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_401(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z401";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z401", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_402(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z402";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z402", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_403(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z403";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z403", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_404(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z404";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z404", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_405(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z405";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z405", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_406(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z406";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z406", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_407(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z407";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z407", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_408(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z408";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z408", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_409(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z409";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z409", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_410(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z410";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z410", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_411(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z411";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z411", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_412(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z412";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z412", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_413(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z413";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z413", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_414(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z414";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z414", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_415(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z415";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z415", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_416(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z416";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z416", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_417(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z417";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z417", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_418(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z418";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z418", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_419(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z419";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z419", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_420(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z420";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z420", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_421(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z421";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z421", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_422(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z422";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z422", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_423(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z423";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z423", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_424(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z424";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z424", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_425(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z425";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z425", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_426(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z426";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z426", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_427(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z427";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z427", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_428(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z428";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z428", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_429(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z429";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z429", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_430(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z430";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z430", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_431(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z431";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z431", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_432(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z432";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z432", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_433(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z433";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z433", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_434(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z434";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z434", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_435(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z435";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z435", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_436(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z436";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z436", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_437(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z437";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z437", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_438(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z438";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z438", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_439(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z439";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z439", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_440(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z440";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z440", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_441(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z441";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z441", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_442(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z442";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z442", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_443(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z443";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z443", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_444(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z444";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z444", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_445(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z445";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z445", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_446(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z446";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z446", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_447(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z447";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z447", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_448(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z448";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z448", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_449(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z449";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z449", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_450(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z450";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z450", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_451(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z451";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z451", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_452(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z452";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z452", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_453(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z453";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z453", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_454(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z454";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z454", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_455(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z455";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z455", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_456(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z456";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z456", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_457(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z457";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z457", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_458(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z458";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z458", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_459(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z459";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z459", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_460(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z460";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z460", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_461(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z461";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z461", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_462(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z462";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z462", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_463(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z463";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z463", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_464(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z464";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z464", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_465(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z465";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z465", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_466(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z466";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z466", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_467(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z467";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z467", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_468(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z468";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z468", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_469(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z469";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z469", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_470(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z470";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z470", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_471(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z471";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z471", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_472(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z472";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z472", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_473(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z473";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z473", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_474(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z474";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z474", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_475(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z475";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z475", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_476(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z476";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z476", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_477(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z477";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z477", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_478(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z478";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z478", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_479(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z479";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z479", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_480(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z480";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z480", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_481(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z481";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z481", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_482(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z482";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z482", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_483(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z483";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z483", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_484(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z484";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z484", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_485(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z485";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z485", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_486(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z486";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z486", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_487(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z487";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z487", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_488(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z488";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z488", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_489(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z489";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z489", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_490(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z490";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z490", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_491(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z491";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z491", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_492(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z492";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z492", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_493(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z493";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z493", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_494(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z494";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z494", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_495(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z495";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z495", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_496(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z496";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z496", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_497(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z497";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z497", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_498(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z498";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z498", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_499(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z499";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z499", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_500(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z500";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z500", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_501(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z501";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z501", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_502(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z502";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z502", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_503(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z503";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z503", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_504(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z504";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z504", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_505(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z505";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z505", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_506(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z506";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z506", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_507(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z507";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z507", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_508(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z508";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z508", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_509(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z509";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z509", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_510(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z510";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z510", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_511(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z511";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z511", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_512(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z512";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z512", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_513(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z513";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z513", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_514(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z514";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z514", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_515(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z515";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z515", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_516(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z516";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z516", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_517(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z517";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z517", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_518(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z518";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z518", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_519(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z519";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z519", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_520(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z520";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z520", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_521(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z521";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z521", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_522(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z522";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z522", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_523(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z523";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z523", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_524(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z524";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z524", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_525(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z525";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z525", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_526(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z526";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z526", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_527(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z527";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z527", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_528(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z528";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z528", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_529(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z529";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z529", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_530(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z530";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z530", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_531(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z531";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z531", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_532(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z532";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z532", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_533(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z533";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z533", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_534(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z534";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z534", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_535(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z535";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z535", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_536(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z536";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z536", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_537(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z537";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z537", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_538(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z538";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z538", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_539(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z539";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z539", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_540(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z540";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z540", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_541(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z541";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z541", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_542(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z542";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z542", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_543(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z543";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z543", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_544(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z544";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z544", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_545(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z545";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z545", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_546(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z546";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z546", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_547(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z547";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z547", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_548(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z548";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z548", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_549(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z549";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z549", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_550(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z550";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z550", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_551(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z551";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z551", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_552(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z552";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z552", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_553(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z553";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z553", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_554(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z554";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z554", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_555(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z555";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z555", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_556(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z556";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z556", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_557(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z557";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z557", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_558(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z558";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z558", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_559(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z559";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z559", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_560(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z560";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z560", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_561(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z561";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z561", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_562(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z562";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z562", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_563(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z563";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z563", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_564(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z564";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z564", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_565(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z565";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z565", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_566(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z566";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z566", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_567(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z567";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z567", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_568(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z568";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z568", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_569(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z569";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z569", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_570(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z570";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z570", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_571(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z571";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z571", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_572(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z572";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z572", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_573(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z573";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z573", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_574(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z574";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z574", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_575(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z575";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z575", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_576(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z576";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z576", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_577(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z577";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z577", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_578(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z578";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z578", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_579(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z579";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z579", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_580(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z580";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z580", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_581(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z581";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z581", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_582(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z582";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z582", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_583(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z583";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z583", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_584(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z584";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z584", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_585(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z585";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z585", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_586(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z586";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z586", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_587(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z587";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z587", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_588(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z588";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z588", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_589(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z589";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z589", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_590(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z590";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z590", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_591(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z591";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z591", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_592(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z592";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z592", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_593(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z593";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z593", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_594(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z594";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z594", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_595(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z595";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z595", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_596(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z596";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z596", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_597(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z597";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z597", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_598(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z598";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z598", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_599(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z599";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z599", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_600(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z600";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z600", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_601(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z601";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z601", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_602(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z602";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z602", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_603(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z603";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z603", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_604(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z604";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z604", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_605(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z605";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z605", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_606(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z606";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z606", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_607(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z607";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z607", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_608(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z608";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z608", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_609(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z609";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z609", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_610(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z610";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z610", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_611(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z611";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z611", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_612(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z612";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z612", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_613(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z613";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z613", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_614(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z614";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z614", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_615(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z615";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z615", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_616(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z616";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z616", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_617(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z617";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z617", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_618(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z618";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z618", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_619(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z619";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z619", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_620(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z620";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z620", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_621(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z621";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z621", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_622(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z622";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z622", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_623(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z623";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z623", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_624(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z624";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z624", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_625(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z625";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z625", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_626(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z626";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z626", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_627(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z627";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z627", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_628(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z628";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z628", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_629(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z629";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z629", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_630(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z630";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z630", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_631(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z631";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z631", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_632(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z632";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z632", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_633(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z633";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z633", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_634(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z634";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z634", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_635(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z635";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z635", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_636(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z636";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z636", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_637(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z637";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z637", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_638(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z638";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z638", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_639(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z639";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z639", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_640(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z640";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z640", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_641(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z641";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z641", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_642(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z642";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z642", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_643(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z643";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z643", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_644(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z644";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z644", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_645(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z645";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z645", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_646(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z646";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z646", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_647(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z647";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z647", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_648(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z648";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z648", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_649(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z649";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z649", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_650(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z650";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z650", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_651(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z651";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z651", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_652(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z652";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z652", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_653(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z653";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z653", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_654(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z654";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z654", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_655(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z655";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z655", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_656(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z656";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z656", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_657(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z657";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z657", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_658(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z658";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z658", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_659(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z659";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z659", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_660(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z660";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z660", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_661(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z661";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z661", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_662(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z662";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z662", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_663(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z663";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z663", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_664(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z664";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z664", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_665(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z665";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z665", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_666(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z666";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z666", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_667(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z667";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z667", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_668(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z668";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z668", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_669(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z669";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z669", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_670(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z670";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z670", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_671(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z671";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z671", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_672(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z672";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z672", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_673(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z673";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z673", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_674(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z674";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z674", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_675(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z675";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z675", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_676(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z676";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z676", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_677(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z677";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z677", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_678(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z678";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z678", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_679(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z679";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z679", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_680(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z680";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z680", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_681(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z681";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z681", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_682(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z682";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z682", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_683(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z683";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z683", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_684(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z684";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z684", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_685(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z685";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z685", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_686(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z686";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z686", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_687(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z687";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z687", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_688(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z688";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z688", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_689(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z689";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z689", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_690(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z690";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z690", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_691(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z691";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z691", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_692(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z692";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z692", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_693(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z693";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z693", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_694(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z694";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z694", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_695(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z695";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z695", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_696(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z696";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z696", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_697(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z697";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z697", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_698(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z698";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z698", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_699(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z699";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z699", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_700(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z700";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z700", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_701(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z701";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z701", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_702(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z702";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z702", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_703(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z703";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z703", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_704(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z704";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z704", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_705(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z705";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z705", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_706(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z706";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z706", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_707(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z707";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z707", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_708(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z708";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z708", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_709(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z709";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z709", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_710(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z710";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z710", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_711(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z711";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z711", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_712(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z712";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z712", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_713(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z713";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z713", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_714(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z714";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z714", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_715(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z715";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z715", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_716(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z716";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z716", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_717(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z717";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z717", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_718(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z718";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z718", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_719(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z719";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z719", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_720(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z720";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z720", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_721(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z721";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z721", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_722(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z722";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z722", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_723(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z723";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z723", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_724(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z724";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z724", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_725(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z725";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z725", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_726(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z726";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z726", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_727(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z727";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z727", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_728(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z728";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z728", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_729(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z729";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z729", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_730(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z730";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z730", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_731(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z731";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z731", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_732(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z732";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z732", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_733(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z733";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z733", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_734(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z734";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z734", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_735(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z735";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z735", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_736(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z736";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z736", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_737(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z737";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z737", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_738(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z738";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z738", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_739(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z739";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z739", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_740(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z740";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z740", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_741(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z741";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z741", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_742(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z742";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z742", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_743(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z743";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z743", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_744(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z744";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z744", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_745(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z745";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z745", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_746(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z746";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z746", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_747(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z747";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z747", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_748(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z748";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z748", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_749(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z749";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z749", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_750(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z750";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z750", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_751(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z751";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z751", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_752(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z752";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z752", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_753(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z753";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z753", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_754(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z754";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z754", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_755(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z755";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z755", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_756(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z756";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z756", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_757(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z757";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z757", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_758(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z758";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z758", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_759(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z759";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z759", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_760(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z760";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z760", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_761(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z761";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z761", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_762(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z762";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z762", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_763(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z763";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z763", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_764(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z764";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z764", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_765(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z765";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z765", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_766(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z766";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z766", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_767(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z767";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z767", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_768(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z768";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z768", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_769(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z769";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z769", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_770(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z770";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z770", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_771(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z771";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z771", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_772(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z772";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z772", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_773(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z773";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z773", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_774(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z774";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z774", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_775(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z775";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z775", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_776(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z776";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z776", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_777(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z777";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z777", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_778(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z778";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z778", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_779(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z779";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z779", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_780(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z780";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z780", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_781(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z781";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z781", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_782(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z782";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z782", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_783(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z783";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z783", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_784(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z784";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z784", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_785(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z785";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z785", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_786(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z786";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z786", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_787(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z787";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z787", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_788(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z788";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z788", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_789(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z789";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z789", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_790(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z790";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z790", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_791(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z791";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z791", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_792(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z792";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z792", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_793(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z793";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z793", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_794(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z794";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z794", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_795(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z795";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z795", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_796(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z796";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z796", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_797(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z797";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z797", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_798(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z798";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z798", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_799(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z799";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z799", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_800(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z800";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z800", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_801(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z801";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z801", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_802(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z802";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z802", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_803(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z803";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z803", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_804(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z804";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z804", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_805(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z805";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z805", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_806(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z806";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z806", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_807(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z807";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z807", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_808(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z808";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z808", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_809(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z809";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z809", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_810(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z810";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z810", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_811(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z811";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z811", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_812(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z812";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z812", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_813(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z813";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z813", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_814(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z814";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z814", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_815(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z815";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z815", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_816(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z816";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z816", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_817(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z817";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z817", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_818(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z818";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z818", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_819(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z819";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z819", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_820(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z820";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z820", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_821(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z821";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z821", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_822(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z822";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z822", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_823(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z823";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z823", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_824(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z824";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z824", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_825(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z825";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z825", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_826(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z826";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z826", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_827(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z827";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z827", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_828(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z828";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z828", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_829(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z829";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z829", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_830(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z830";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z830", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_831(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z831";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z831", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_832(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z832";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z832", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_833(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z833";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z833", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_834(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z834";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z834", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_835(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z835";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z835", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_836(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z836";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z836", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_837(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z837";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z837", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_838(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z838";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z838", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_839(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z839";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z839", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_840(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z840";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z840", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_841(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z841";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z841", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_842(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z842";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z842", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_843(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z843";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z843", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_844(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z844";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z844", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_845(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z845";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z845", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_846(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z846";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z846", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_847(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z847";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z847", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_848(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z848";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z848", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_849(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z849";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z849", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_850(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z850";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z850", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_851(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z851";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z851", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_852(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z852";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z852", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_853(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z853";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z853", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_854(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z854";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z854", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_855(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z855";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z855", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_856(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z856";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z856", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_857(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z857";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z857", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_858(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z858";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z858", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_859(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z859";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z859", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_860(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z860";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z860", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_861(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z861";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z861", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_862(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z862";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z862", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_863(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z863";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z863", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_864(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z864";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z864", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_865(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z865";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z865", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_866(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z866";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z866", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_867(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z867";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z867", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_868(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z868";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z868", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_869(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z869";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z869", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_870(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z870";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z870", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_871(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z871";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z871", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_872(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z872";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z872", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_873(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z873";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z873", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_874(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z874";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z874", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_875(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z875";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z875", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_876(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z876";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z876", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_877(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z877";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z877", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_878(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z878";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z878", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_879(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z879";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z879", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_880(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z880";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z880", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_881(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z881";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z881", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_882(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z882";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z882", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_883(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z883";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z883", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_884(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z884";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z884", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_885(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z885";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z885", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_886(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z886";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z886", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_887(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z887";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z887", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_888(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z888";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z888", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_889(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z889";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z889", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_890(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z890";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z890", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_891(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z891";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z891", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_892(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z892";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z892", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_893(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z893";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z893", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_894(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z894";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z894", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_895(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z895";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z895", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_896(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z896";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z896", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_897(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z897";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z897", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_898(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z898";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z898", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_899(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z899";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z899", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_900(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z900";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z900", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_901(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z901";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z901", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_902(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z902";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z902", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_903(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z903";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z903", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_904(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z904";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z904", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_905(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z905";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z905", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_906(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z906";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z906", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_907(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z907";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z907", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_908(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z908";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z908", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_909(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z909";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z909", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_910(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z910";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z910", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_911(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z911";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z911", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_912(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z912";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z912", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_913(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z913";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z913", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_914(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z914";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z914", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_915(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z915";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z915", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_916(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z916";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z916", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_917(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z917";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z917", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_918(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z918";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z918", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_919(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z919";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z919", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_920(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z920";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z920", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_921(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z921";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z921", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_922(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z922";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z922", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_923(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z923";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z923", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_924(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z924";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z924", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_925(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z925";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z925", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_926(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z926";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z926", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_927(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z927";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z927", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_928(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z928";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z928", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_929(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z929";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z929", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_930(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z930";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z930", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_931(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z931";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z931", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_932(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z932";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z932", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_933(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z933";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z933", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_934(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z934";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z934", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_935(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z935";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z935", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_936(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z936";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z936", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_937(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z937";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z937", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_938(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z938";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z938", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_939(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z939";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z939", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_940(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z940";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z940", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_941(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z941";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z941", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_942(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z942";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z942", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_943(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z943";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z943", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_944(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z944";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z944", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_945(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z945";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z945", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_946(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z946";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z946", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_947(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z947";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z947", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_948(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z948";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z948", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_949(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z949";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z949", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_950(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z950";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z950", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_951(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z951";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z951", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_952(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z952";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z952", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_953(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z953";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z953", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_954(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z954";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z954", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_955(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z955";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z955", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_956(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z956";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z956", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_957(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z957";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z957", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_958(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z958";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z958", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_959(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z959";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z959", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_960(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z960";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z960", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_961(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z961";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z961", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_962(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z962";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z962", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_963(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z963";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z963", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_964(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z964";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z964", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_965(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z965";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z965", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_966(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z966";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z966", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_967(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z967";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z967", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_968(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z968";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z968", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_969(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z969";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z969", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_970(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z970";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z970", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_971(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z971";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z971", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_972(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z972";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z972", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_973(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z973";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z973", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_974(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z974";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z974", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_975(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z975";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z975", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_976(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z976";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z976", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_977(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z977";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z977", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_978(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z978";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z978", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_979(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z979";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z979", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_980(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z980";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z980", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_981(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z981";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z981", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_982(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z982";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z982", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_983(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z983";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z983", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_984(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z984";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z984", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_985(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z985";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z985", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_986(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z986";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z986", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_987(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z987";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z987", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_988(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z988";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z988", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_989(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z989";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z989", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_990(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z990";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z990", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_991(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z991";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z991", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_992(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z992";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z992", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_993(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z993";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z993", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_994(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z994";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z994", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_995(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z995";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z995", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_996(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z996";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z996", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_997(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z997";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z997", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_998(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z998";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z998", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_999(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z999";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z999", params, body).await)
}
