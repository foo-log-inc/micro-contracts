// The formats of the processor (format.js of @cfworker/json-schema 4.1.7). Its regular expressions are ECMAScript literals; each is written here in the
// syntax of the crate regex with the same matches: `\d` is ASCII (`[0-9]`), the flag `i` without `u` folds the ASCII letters only (the classes are spelled
// with both cases), `\s` and `.` are the sets of ECMAScript, and the negative lookaheads of URL_ are written as the alternatives they leave.

use std::sync::OnceLock;

use ::regex::Regex;

use super::json::is_js_space;
use super::pattern::ecma_pattern;
use super::value::utf16_length;

/// The white space and line terminators of ECMAScript (`\s`), and the line terminators (what `.` does not match).
const JS_SPACE_CLASS: &str =
    r"\t\n\v\f\r \x{a0}\x{1680}\x{2000}-\x{200a}\x{2028}\x{2029}\x{202f}\x{205f}\x{3000}\x{feff}";
const JS_LINE_TERMINATORS: &str = r"\n\r\x{2028}\x{2029}";

// The IPv4 alternative of URL_ without its lookaheads: an octet of the alternative is `1?\d{1,2}|2[0-4]\d|25[0-5]`, the first `[1-9]\d?|1\d\d|2[01]\d|22[0-3]`.
const URL_OCTET: &str = r"(?:1?\d{1,2}|2[0-4]\d|25[0-5])";
const URL_LAST_OCTET: &str = r"(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))";

const URIREF: &str = r#"^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$"#;
const URITEMPLATE: &str = r#"^(?:(?:[^\x00-\x20\x7f"<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?:\.(?:[a-z0-9_]|%[0-9a-f]{2})+)*(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?:\.(?:[a-z0-9_]|%[0-9a-f]{2})+)*(?::[1-9][0-9]{0,3}|\*)?)*\})*$"#;
const URI_PATTERN: &str = r#"^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$"#;
const IPV6: &str = r"^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$";

/// The source of a regular expression of format.js in the syntax of the crate regex: `\d` is `[0-9]`, `\/` is `/`, and with `caseless` the classes `a-z`
/// and `a-f` hold both cases (the flag `i` without `u`).
fn translate(source: &str, caseless: bool) -> String {
    let s = source.replace(r"\d", "[0-9]").replace(r"\/", "/");
    if caseless {
        s.replace("a-z", "a-zA-Z").replace("a-f", "a-fA-F")
    } else {
        s
    }
}

fn compiled(source: &str, caseless: bool) -> Regex {
    Regex::new(&translate(source, caseless))
        .expect("ssotcheck: a regular expression of the formats does not compile")
}

// The regular expressions of the formats, each compiled when it is first used (a program that checks no format compiles none).

fn date() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(r"^(\d\d\d\d)-(\d\d)-(\d\d)$", false))
}

fn time() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        compiled(
            r"^(\d\d):(\d\d):(\d\d)(\.\d+)?([zZ]|([+-])(\d\d):(\d\d))?$",
            false,
        )
    })
}

fn hostname() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        compiled(
            r"^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*$",
            true,
        )
    })
}

fn uri_ref() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(URIREF, true))
}

fn uri_template() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(URITEMPLATE, true))
}

fn url() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        // A first octet other than 10, 127, 169, 172 and 192; 169 with a second octet other than 254; 172 with a second octet other than 16 to 31 (two
        // digits); 192 with a second octet other than 168.
        let url_ipv4 = format!(
            r"(?:(?:[1-9]|1[1-9]|[2-9]\d|1(?:[013458]\d|2[0-689]|6[0-8]|7[013-9]|9[013-9])|2[01]\d|22[0-3])(?:\.{o}){{2}}{l}|169\.(?:1?\d{{1,2}}|2[0-4]\d|25[0-35])\.{o}{l}|172\.(?:\d|0\d|1[0-5]|3[2-9]|[4-9]\d|1\d\d|2[0-4]\d|25[0-5])\.{o}{l}|192\.(?:\d|\d\d|1[0-57-9]\d|16[0-79]|2[0-4]\d|25[0-5])\.{o}{l})",
            o = URL_OCTET,
            l = URL_LAST_OCTET
        );
        let url = format!(
            r"(?i)^(?:(?:https?|ftp)://)(?:[^{s}]+(?::[^{s}]*)?@)?(?:{ip}|(?:(?:[a-z\x{{00a1}}-\x{{ffff}}0-9]+-?)*[a-z\x{{00a1}}-\x{{ffff}}0-9]+)(?:\.(?:[a-z\x{{00a1}}-\x{{ffff}}0-9]+-?)*[a-z\x{{00a1}}-\x{{ffff}}0-9]+)*(?:\.(?:[a-z\x{{00a1}}-\x{{ffff}}]{{2,}})))(?::\d{{2,5}})?(?:/[^{s}]*)?$",
            s = JS_SPACE_CLASS,
            ip = url_ipv4
        );
        compiled(&url, false)
    })
}

fn uuid() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(r"^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$", true))
}

fn json_pointer() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(r"^(?:/(?:[^~/]|~0|~1)*)*$", false))
}

fn json_pointer_fragment() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        compiled(
            r"^#(?:/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$",
            true,
        )
    })
}

fn relative_json_pointer() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(r"^(?:0|[1-9][0-9]*)(?:#|(?:/(?:[^~/]|~0|~1)*)*)$", false))
}

fn email_address() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(&format!(r#"^("(?:[\x20-\x21\x23-\x5b\x5d-\x7e]|\\[\x20-\x7e])*"|[a-z0-9.!#$%&'*+/=?^_`{{|}}~-]+)@([^{}]+)$"#, JS_LINE_TERMINATORS), true))
}

fn ipv4() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        compiled(
            r"^(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)$",
            false,
        )
    })
}

fn ipv6() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(IPV6, true))
}

fn duration() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(r"^P(?:\d+W|(?:(?:\d+Y(?:\d+M(?:\d+D)?)?|\d+M(?:\d+D)?|\d+D)(?:T(?:\d+H(?:\d+M(?:\d+S)?)?|\d+M(?:\d+S)?|\d+S))?|T(?:\d+H(?:\d+M(?:\d+S)?)?|\d+M(?:\d+S)?|\d+S)))$", false))
}

fn uri_pattern() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(URI_PATTERN, true))
}

fn ipv6_prefix() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(r"^(?:[iI][pP][vV]6:)", false))
}

fn z_anchor() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| compiled(r"[^\\]\\Z", false))
}

/// The format of the processor named `name` applied to `s`: `None` when the processor has no such format (it does not judge the value), else whether `s`
/// matches it.
pub(crate) fn check_format(name: &str, s: &str) -> Option<bool> {
    Some(match name {
        "date" => is_date(s),
        "time" => is_time(true, s),
        "date-time" => is_date_time(s),
        "duration" => duration().is_match(s),
        "uri" => s.contains(['/', ':']) && uri_pattern().is_match(s),
        "uri-reference" => uri_ref().is_match(s),
        "uri-template" => uri_template().is_match(s),
        "url" => url().is_match(s),
        "email" => is_email(s),
        "hostname" => is_hostname(s),
        "ipv4" => ipv4().is_match(s),
        "ipv6" => ipv6().is_match(s),
        "regex" => is_regex(s),
        "uuid" => uuid().is_match(s),
        "json-pointer" => json_pointer().is_match(s),
        "json-pointer-uri-fragment" => json_pointer_fragment().is_match(s),
        "relative-json-pointer" => relative_json_pointer().is_match(s),
        _ => return None,
    })
}

/// The names of the formats of the processor (the own members of the object `format`).
pub(crate) const FORMAT_NAMES: &[&str] = &[
    "date",
    "time",
    "date-time",
    "duration",
    "uri",
    "uri-reference",
    "uri-template",
    "url",
    "email",
    "hostname",
    "ipv4",
    "ipv6",
    "regex",
    "uuid",
    "json-pointer",
    "json-pointer-uri-fragment",
    "relative-json-pointer",
];

/// HOSTNAME, whose lookahead `(?=.{1,253}$)` bounds the length (the rest matches ASCII only).
fn is_hostname(s: &str) -> bool {
    utf16_length(s) <= 253 && hostname().is_match(s)
}

const DAYS: [u32; 13] = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

fn is_leap_year(year: u32) -> bool {
    year.is_multiple_of(4) && (!year.is_multiple_of(100) || year.is_multiple_of(400))
}

fn is_date(s: &str) -> bool {
    let Some(m) = date().captures(s) else {
        return false;
    };
    let number = |i: usize| {
        m.get(i)
            .map_or(0, |g| g.as_str().parse::<u32>().unwrap_or(0))
    };
    let (year, month, day) = (number(1), number(2), number(3));
    if !(1..=12).contains(&month) || day < 1 {
        return false;
    }
    let max_day = if month == 2 && is_leap_year(year) {
        29
    } else {
        DAYS[month as usize]
    };
    day <= max_day
}

fn is_time(full: bool, s: &str) -> bool {
    let Some(m) = time().captures(s) else {
        return false;
    };
    let number = |i: usize| {
        m.get(i)
            .map_or(0, |g| g.as_str().parse::<i64>().unwrap_or(0))
    };
    let (hour, minute, second) = (number(1), number(2), number(3));
    let has_zone = m.get(5).is_some();
    let sign = m.get(6).map_or("", |g| g.as_str());
    let (offset_hour, offset_minute) = (number(7), number(8));
    if hour > 23
        || minute > 59
        || second > 60
        || offset_hour > 23
        || offset_minute > 59
        || (full && !has_zone)
    {
        return false;
    }
    if second < 60 {
        return true;
    }
    let direction = match sign {
        "+" => 1,
        "-" => -1,
        _ => 0,
    };
    let utc_minute =
        (hour * 60 + minute - direction * (offset_hour * 60 + offset_minute) + 24 * 60) % (24 * 60);
    utc_minute == 23 * 60 + 59
}

/// DATE_TIME_SEPARATOR (`/t|\s/i`) splits at each `t`, `T` and white space: exactly two parts, a date and a time.
fn is_date_time(s: &str) -> bool {
    let parts: Vec<&str> = s
        .split(|c: char| c == 't' || c == 'T' || is_js_space(c))
        .collect();
    parts.len() == 2 && is_date(parts[0]) && is_time(true, parts[1])
}

fn is_email(s: &str) -> bool {
    let Some(m) = email_address().captures(s) else {
        return false;
    };
    let name = m.get(1).map_or("", |g| g.as_str());
    let host = m.get(2).map_or("", |g| g.as_str());
    if name.is_empty() || host.is_empty() || utf16_length(name) > 64 || utf16_length(host) > 253 {
        return false;
    }
    if !name.starts_with('"')
        && (name.starts_with('.') || name.ends_with('.') || name.contains(".."))
    {
        return false;
    }
    if host.starts_with('[') && host.ends_with(']') && host.len() >= 2 {
        let address = &host[1..host.len() - 1];
        if ipv6_prefix().is_match(address) {
            return ipv6().is_match(&address[5..]);
        }
        return ipv4().is_match(address);
    }
    is_hostname(host)
}

/// The format `regex`: no `\Z` anchor, and a regular expression that the one reader of regular expressions (`ecma_pattern`) accepts.
fn is_regex(s: &str) -> bool {
    !z_anchor().is_match(s) && ecma_pattern(s).is_ok()
}
