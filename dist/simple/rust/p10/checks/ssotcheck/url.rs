// The URL parser of the WHATWG URL Standard (the basic URL parser, without a state override), which JavaScript's `URL` implements: the processor resolves
// `$id`, `$ref` and `$anchor` with it, and `Std.urlPathname` reads the path of a URL with it.
// The host of a URL whose domain has a code point that is not ASCII is mapped by lower-casing and Punycode (RFC 3492); the full mapping of UTS 46 (the
// normalization and the disallowed code points) is not in the standard library of Rust.

#[derive(Clone, Debug)]
pub(crate) struct UrlRecord {
    scheme: String,
    username: String,
    password: String,
    host: Option<String>,
    port: Option<u32>,
    path: Vec<String>,
    opaque: bool,
    opaque_path: String,
    query: Option<String>,
    fragment: Option<String>,
}

fn default_port(scheme: &str) -> Option<Option<u32>> {
    match scheme {
        "ftp" => Some(Some(21)),
        "file" => Some(None),
        "http" | "ws" => Some(Some(80)),
        "https" | "wss" => Some(Some(443)),
        _ => None,
    }
}

impl UrlRecord {
    fn special(&self) -> bool {
        default_port(&self.scheme).is_some()
    }

    /// The serialization of the URL (`href`).
    pub(crate) fn href(&self) -> String {
        let mut out = String::new();
        out.push_str(&self.scheme);
        out.push(':');
        if let Some(host) = &self.host {
            out.push_str("//");
            if !self.username.is_empty() || !self.password.is_empty() {
                out.push_str(&self.username);
                if !self.password.is_empty() {
                    out.push(':');
                    out.push_str(&self.password);
                }
                out.push('@');
            }
            out.push_str(host);
            if let Some(port) = self.port {
                out.push(':');
                out.push_str(&port.to_string());
            }
        } else if !self.opaque && self.path.len() > 1 && self.path[0].is_empty() {
            out.push_str("/.");
        }
        out.push_str(&self.pathname());
        if let Some(query) = &self.query {
            out.push('?');
            out.push_str(query);
        }
        if let Some(fragment) = &self.fragment {
            out.push('#');
            out.push_str(fragment);
        }
        out
    }

    /// The getter `pathname` of URL.
    pub(crate) fn pathname(&self) -> String {
        if self.opaque {
            return self.opaque_path.clone();
        }
        let mut out = String::new();
        for segment in &self.path {
            out.push('/');
            out.push_str(segment);
        }
        out
    }

    /// The getter `hash` of URL.
    pub(crate) fn hash(&self) -> String {
        match &self.fragment {
            Some(f) if !f.is_empty() => format!("#{}", f),
            _ => String::new(),
        }
    }

    /// The setter `hash` of URL.
    pub(crate) fn set_hash(&mut self, value: &str) {
        if value.is_empty() {
            self.fragment = None;
            return;
        }
        let value = value.strip_prefix('#').unwrap_or(value);
        let mut out = String::new();
        for c in value.chars() {
            if c == '\t' || c == '\n' || c == '\r' {
                continue;
            }
            out.push_str(&percent_encode_code_point(c, in_fragment_set));
        }
        self.fragment = Some(out);
    }

    fn shorten_path(&mut self) {
        if self.scheme == "file"
            && self.path.len() == 1
            && is_normalized_drive_letter(&self.path[0])
        {
            return;
        }
        self.path.pop();
    }
}

// The percent-encode sets of the standard.
fn in_c0_control_set(c: char) -> bool {
    !('\u{20}'..='\u{7e}').contains(&c)
}
fn in_fragment_set(c: char) -> bool {
    in_c0_control_set(c) || matches!(c, ' ' | '"' | '<' | '>' | '`')
}
fn in_query_set(c: char) -> bool {
    in_c0_control_set(c) || matches!(c, ' ' | '"' | '#' | '<' | '>')
}
fn in_special_query_set(c: char) -> bool {
    in_query_set(c) || c == '\''
}
fn in_path_set(c: char) -> bool {
    in_query_set(c) || matches!(c, '?' | '^' | '`' | '{' | '}')
}
fn in_userinfo_set(c: char) -> bool {
    in_path_set(c) || matches!(c, '/' | ':' | ';' | '=' | '@' | '['..='^' | '|')
}

const UPPER_HEX: &[u8; 16] = b"0123456789ABCDEF";

fn percent_encode_code_point(c: char, in_set: fn(char) -> bool) -> String {
    if !in_set(c) {
        return c.to_string();
    }
    let mut buf = [0u8; 4];
    let mut out = String::new();
    for &b in c.encode_utf8(&mut buf).as_bytes() {
        out.push('%');
        out.push(UPPER_HEX[(b >> 4) as usize] as char);
        out.push(UPPER_HEX[(b & 0xF) as usize] as char);
    }
    out
}

fn is_drive_letter(s: &[char]) -> bool {
    s.len() == 2 && s[0].is_ascii_alphabetic() && (s[1] == ':' || s[1] == '|')
}

fn is_normalized_drive_letter(s: &str) -> bool {
    let chars: Vec<char> = s.chars().collect();
    is_drive_letter(&chars) && chars[1] == ':'
}

fn starts_with_drive_letter(r: &[char]) -> bool {
    r.len() >= 2
        && r[0].is_ascii_alphabetic()
        && (r[1] == ':' || r[1] == '|')
        && (r.len() == 2 || matches!(r[2], '/' | '\\' | '?' | '#'))
}

fn is_single_dot(s: &str) -> bool {
    s == "." || s.eq_ignore_ascii_case("%2e")
}

fn is_double_dot(s: &str) -> bool {
    matches!(
        s.to_ascii_lowercase().as_str(),
        ".." | ".%2e" | "%2e." | "%2e%2e"
    )
}

#[derive(Clone, Copy, PartialEq)]
enum State {
    SchemeStart,
    Scheme,
    NoScheme,
    SpecialRelativeOrAuthority,
    PathOrAuthority,
    Relative,
    RelativeSlash,
    SpecialAuthoritySlashes,
    SpecialAuthorityIgnoreSlashes,
    Authority,
    Host,
    Port,
    File,
    FileSlash,
    FileHost,
    PathStart,
    Path,
    OpaquePath,
    Query,
    Fragment,
}

/// The basic URL parser of the standard; `None` is failure.
pub(crate) fn parse_url(text: &str, base: Option<&UrlRecord>) -> Option<UrlRecord> {
    let trimmed = text.trim_matches(|c: char| c <= '\u{20}');
    let input: Vec<char> = trimmed
        .chars()
        .filter(|&c| c != '\t' && c != '\n' && c != '\r')
        .collect();
    let mut u = UrlRecord {
        scheme: String::new(),
        username: String::new(),
        password: String::new(),
        host: None,
        port: None,
        path: Vec::new(),
        opaque: false,
        opaque_path: String::new(),
        query: None,
        fragment: None,
    };
    let mut state = State::SchemeStart;
    let mut buffer: Vec<char> = Vec::new();
    let (mut at_sign_seen, mut inside_brackets, mut password_token_seen) = (false, false, false);
    let remaining_starts_with = |p: isize, s: char| input.get((p + 1) as usize) == Some(&s);
    let mut p: isize = 0;
    loop {
        let c: Option<char> = if p >= 0 {
            input.get(p as usize).copied()
        } else {
            None
        };
        let mut special = u.special();
        match state {
            State::SchemeStart => {
                if c.is_some_and(|c| c.is_ascii_alphabetic()) {
                    buffer.push(c.unwrap().to_ascii_lowercase());
                    state = State::Scheme;
                } else {
                    state = State::NoScheme;
                    p -= 1;
                }
            }
            State::Scheme => match c {
                Some(c) if c.is_ascii_alphanumeric() || c == '+' || c == '-' || c == '.' => {
                    buffer.push(c.to_ascii_lowercase())
                }
                Some(':') => {
                    u.scheme = buffer.iter().collect();
                    buffer.clear();
                    if u.scheme == "file" {
                        state = State::File;
                    } else if u.special() && base.is_some_and(|b| b.scheme == u.scheme) {
                        state = State::SpecialRelativeOrAuthority;
                    } else if u.special() {
                        state = State::SpecialAuthoritySlashes;
                    } else if remaining_starts_with(p, '/') {
                        state = State::PathOrAuthority;
                        p += 1;
                    } else {
                        u.opaque = true;
                        state = State::OpaquePath;
                    }
                }
                _ => {
                    buffer.clear();
                    state = State::NoScheme;
                    p = -1;
                }
            },
            State::NoScheme => {
                let base = base?;
                if base.opaque && c != Some('#') {
                    return None;
                }
                if base.opaque && c == Some('#') {
                    u.scheme = base.scheme.clone();
                    u.opaque = true;
                    u.opaque_path = base.opaque_path.clone();
                    u.query = base.query.clone();
                    u.fragment = Some(String::new());
                    state = State::Fragment;
                } else if base.scheme != "file" {
                    state = State::Relative;
                    p -= 1;
                } else {
                    state = State::File;
                    p -= 1;
                }
            }
            State::SpecialRelativeOrAuthority => {
                if c == Some('/') && remaining_starts_with(p, '/') {
                    state = State::SpecialAuthorityIgnoreSlashes;
                    p += 1;
                } else {
                    state = State::Relative;
                    p -= 1;
                }
            }
            State::PathOrAuthority => {
                if c == Some('/') {
                    state = State::Authority;
                } else {
                    state = State::Path;
                    p -= 1;
                }
            }
            State::Relative => {
                let base = base?;
                u.scheme = base.scheme.clone();
                special = u.special();
                if c == Some('/') || (special && c == Some('\\')) {
                    state = State::RelativeSlash;
                } else {
                    u.username = base.username.clone();
                    u.password = base.password.clone();
                    u.host = base.host.clone();
                    u.port = base.port;
                    u.path = base.path.clone();
                    u.query = base.query.clone();
                    if c == Some('?') {
                        u.query = Some(String::new());
                        state = State::Query;
                    } else if c == Some('#') {
                        u.fragment = Some(String::new());
                        state = State::Fragment;
                    } else if c.is_some() {
                        u.query = None;
                        u.shorten_path();
                        state = State::Path;
                        p -= 1;
                    }
                }
            }
            State::RelativeSlash => {
                let base = base?;
                if special && (c == Some('/') || c == Some('\\')) {
                    state = State::SpecialAuthorityIgnoreSlashes;
                } else if c == Some('/') {
                    state = State::Authority;
                } else {
                    u.username = base.username.clone();
                    u.password = base.password.clone();
                    u.host = base.host.clone();
                    u.port = base.port;
                    state = State::Path;
                    p -= 1;
                }
            }
            State::SpecialAuthoritySlashes => {
                if c == Some('/') && remaining_starts_with(p, '/') {
                    p += 1;
                } else {
                    p -= 1;
                }
                state = State::SpecialAuthorityIgnoreSlashes;
            }
            State::SpecialAuthorityIgnoreSlashes => {
                if c != Some('/') && c != Some('\\') {
                    state = State::Authority;
                    p -= 1;
                }
            }
            State::Authority => {
                if c == Some('@') {
                    if at_sign_seen {
                        let mut prefixed: Vec<char> = "%40".chars().collect();
                        prefixed.append(&mut buffer);
                        buffer = prefixed;
                    }
                    at_sign_seen = true;
                    for &cp in &buffer {
                        if cp == ':' && !password_token_seen {
                            password_token_seen = true;
                            continue;
                        }
                        let encoded = percent_encode_code_point(cp, in_userinfo_set);
                        if password_token_seen {
                            u.password.push_str(&encoded);
                        } else {
                            u.username.push_str(&encoded);
                        }
                    }
                    buffer.clear();
                } else if c.is_none()
                    || matches!(c, Some('/' | '?' | '#'))
                    || (special && c == Some('\\'))
                {
                    if at_sign_seen && buffer.is_empty() {
                        return None;
                    }
                    p -= buffer.len() as isize + 1;
                    buffer.clear();
                    state = State::Host;
                } else if let Some(c) = c {
                    buffer.push(c);
                }
            }
            State::Host => {
                if c == Some(':') && !inside_brackets {
                    if buffer.is_empty() {
                        return None;
                    }
                    u.host = Some(parse_host(&buffer, !special)?);
                    buffer.clear();
                    state = State::Port;
                } else if c.is_none()
                    || matches!(c, Some('/' | '?' | '#'))
                    || (special && c == Some('\\'))
                {
                    p -= 1;
                    if special && buffer.is_empty() {
                        return None;
                    }
                    u.host = Some(parse_host(&buffer, !special)?);
                    buffer.clear();
                    state = State::PathStart;
                } else {
                    if c == Some('[') {
                        inside_brackets = true;
                    } else if c == Some(']') {
                        inside_brackets = false;
                    }
                    buffer.push(c.unwrap());
                }
            }
            State::Port => {
                if c.is_some_and(|c| c.is_ascii_digit()) {
                    buffer.push(c.unwrap());
                } else if c.is_none()
                    || matches!(c, Some('/' | '?' | '#'))
                    || (special && c == Some('\\'))
                {
                    if !buffer.is_empty() {
                        let mut port: u32 = 0;
                        for d in &buffer {
                            port = port * 10 + d.to_digit(10).unwrap_or(0);
                            if port > 65535 {
                                return None;
                            }
                        }
                        u.port = if default_port(&u.scheme) == Some(Some(port)) {
                            None
                        } else {
                            Some(port)
                        };
                        buffer.clear();
                    }
                    state = State::PathStart;
                    p -= 1;
                } else {
                    return None;
                }
            }
            State::File => {
                u.scheme = "file".to_string();
                u.host = Some(String::new());
                if c == Some('/') || c == Some('\\') {
                    state = State::FileSlash;
                } else if let Some(base) = base.filter(|b| b.scheme == "file") {
                    u.host = base.host.clone();
                    u.path = base.path.clone();
                    u.query = base.query.clone();
                    if c == Some('?') {
                        u.query = Some(String::new());
                        state = State::Query;
                    } else if c == Some('#') {
                        u.fragment = Some(String::new());
                        state = State::Fragment;
                    } else if c.is_some() {
                        u.query = None;
                        if !starts_with_drive_letter(&input[p as usize..]) {
                            u.shorten_path();
                        } else {
                            u.path.clear();
                        }
                        state = State::Path;
                        p -= 1;
                    }
                } else {
                    state = State::Path;
                    p -= 1;
                }
            }
            State::FileSlash => {
                if c == Some('/') || c == Some('\\') {
                    state = State::FileHost;
                } else {
                    if let Some(base) = base.filter(|b| b.scheme == "file") {
                        u.host = base.host.clone();
                        let rest = &input[(p.max(0) as usize).min(input.len())..];
                        if !starts_with_drive_letter(rest)
                            && base
                                .path
                                .first()
                                .is_some_and(|first| is_normalized_drive_letter(first))
                        {
                            u.path.push(base.path[0].clone());
                        }
                    }
                    state = State::Path;
                    p -= 1;
                }
            }
            State::FileHost => {
                if c.is_none() || matches!(c, Some('/' | '\\' | '?' | '#')) {
                    p -= 1;
                    if is_drive_letter(&buffer) {
                        state = State::Path;
                    } else if buffer.is_empty() {
                        u.host = Some(String::new());
                        state = State::PathStart;
                    } else {
                        let mut host = parse_host(&buffer, !special)?;
                        if host == "localhost" {
                            host = String::new();
                        }
                        u.host = Some(host);
                        buffer.clear();
                        state = State::PathStart;
                    }
                } else if let Some(c) = c {
                    buffer.push(c);
                }
            }
            State::PathStart => {
                if special {
                    state = State::Path;
                    if c != Some('/') && c != Some('\\') {
                        p -= 1;
                    }
                } else if c == Some('?') {
                    u.query = Some(String::new());
                    state = State::Query;
                } else if c == Some('#') {
                    u.fragment = Some(String::new());
                    state = State::Fragment;
                } else if c.is_some() {
                    state = State::Path;
                    if c != Some('/') {
                        p -= 1;
                    }
                }
            }
            State::Path => {
                let slash = c == Some('/') || (special && c == Some('\\'));
                if c.is_none() || slash || c == Some('?') || c == Some('#') {
                    let mut segment: String = buffer.iter().collect();
                    if is_double_dot(&segment) {
                        u.shorten_path();
                        if !slash {
                            u.path.push(String::new());
                        }
                    } else if is_single_dot(&segment) && !slash {
                        u.path.push(String::new());
                    } else if !is_single_dot(&segment) {
                        if u.scheme == "file" && u.path.is_empty() && is_drive_letter(&buffer) {
                            segment = format!("{}:", buffer[0]);
                        }
                        u.path.push(segment);
                    }
                    buffer.clear();
                    if c == Some('?') {
                        u.query = Some(String::new());
                        state = State::Query;
                    } else if c == Some('#') {
                        u.fragment = Some(String::new());
                        state = State::Fragment;
                    }
                } else if let Some(c) = c {
                    buffer.extend(percent_encode_code_point(c, in_path_set).chars());
                }
            }
            State::OpaquePath => {
                if c == Some('?') {
                    u.query = Some(String::new());
                    state = State::Query;
                } else if c == Some('#') {
                    u.fragment = Some(String::new());
                    state = State::Fragment;
                } else if let Some(c) = c {
                    u.opaque_path
                        .push_str(&percent_encode_code_point(c, in_c0_control_set));
                }
            }
            State::Query => {
                if c.is_none() || c == Some('#') {
                    let set = if special {
                        in_special_query_set
                    } else {
                        in_query_set
                    };
                    let encoded: String = buffer
                        .iter()
                        .map(|&cp| percent_encode_code_point(cp, set))
                        .collect();
                    u.query.get_or_insert_with(String::new).push_str(&encoded);
                    buffer.clear();
                    if c == Some('#') {
                        u.fragment = Some(String::new());
                        state = State::Fragment;
                    }
                } else if let Some(c) = c {
                    buffer.push(c);
                }
            }
            State::Fragment => {
                if let Some(c) = c {
                    u.fragment
                        .get_or_insert_with(String::new)
                        .push_str(&percent_encode_code_point(c, in_fragment_set));
                }
            }
        }
        if p >= input.len() as isize {
            break;
        }
        p += 1;
    }
    Some(u)
}

/// A forbidden host code point of the standard.
fn is_forbidden_host_code_point(c: char) -> bool {
    matches!(
        c,
        '\0' | '\t'
            | '\n'
            | '\r'
            | ' '
            | '#'
            | '/'
            | ':'
            | '<'
            | '>'
            | '?'
            | '@'
            | '['
            | '\\'
            | ']'
            | '^'
            | '|'
    )
}

fn is_forbidden_domain_code_point(c: char) -> bool {
    is_forbidden_host_code_point(c) || c <= '\u{1f}' || c == '%' || c == '\u{7f}'
}

/// The host parser of the standard; the result is the serialization of the host.
fn parse_host(input: &[char], opaque: bool) -> Option<String> {
    if input.first() == Some(&'[') {
        if input.last() != Some(&']') || input.len() < 2 {
            return None;
        }
        let address = parse_ipv6(&input[1..input.len() - 1])?;
        return Some(format!("[{}]", serialize_ipv6(&address)));
    }
    if opaque {
        let mut out = String::new();
        for &c in input {
            if is_forbidden_host_code_point(c) {
                return None;
            }
            out.push_str(&percent_encode_code_point(c, in_c0_control_set));
        }
        return Some(out);
    }
    let text: String = input.iter().collect();
    let domain = String::from_utf8_lossy(&percent_decode(&text)).into_owned();
    let ascii = domain_to_ascii(&domain)?;
    if ends_in_a_number(&ascii) {
        let address = parse_ipv4(&ascii)?;
        return Some(format!(
            "{}.{}.{}.{}",
            address >> 24,
            (address >> 16) & 0xFF,
            (address >> 8) & 0xFF,
            address & 0xFF
        ));
    }
    Some(ascii)
}

/// The percent-decoding of the standard (a `%` that does not start an escape stays).
fn percent_decode(s: &str) -> Vec<u8> {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(high), Some(low)) = (
                (bytes[i + 1] as char).to_digit(16),
                (bytes[i + 2] as char).to_digit(16),
            ) {
                out.push((high * 16 + low) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    out
}

/// The domain to ASCII of the standard with beStrict false.
fn domain_to_ascii(domain: &str) -> Option<String> {
    let result = if domain.is_ascii() {
        domain.to_ascii_lowercase()
    } else {
        let mut mapped = String::new();
        for c in domain.chars() {
            match c {
                '\u{3002}' | '\u{ff0e}' | '\u{ff61}' => mapped.push('.'),
                '\u{ad}' | '\u{200b}' | '\u{2060}' | '\u{feff}' => {}
                _ => mapped.extend(c.to_lowercase()),
            }
        }
        let mut labels: Vec<String> = Vec::new();
        for label in mapped.split('.') {
            if label.is_ascii() {
                labels.push(label.to_string());
            } else {
                labels.push(format!("xn--{}", punycode(label)));
            }
        }
        labels.join(".")
    };
    if result.is_empty() || result.chars().any(is_forbidden_domain_code_point) {
        return None;
    }
    Some(result)
}

/// The encoding of RFC 3492.
fn punycode(label: &str) -> String {
    const BASE: u64 = 36;
    const T_MIN: u64 = 1;
    const T_MAX: u64 = 26;
    const SKEW: u64 = 38;
    const DAMP: u64 = 700;
    let input: Vec<u64> = label.chars().map(|c| c as u64).collect();
    let mut out: Vec<u8> = input
        .iter()
        .filter(|&&c| c < 0x80)
        .map(|&c| c as u8)
        .collect();
    let b = out.len();
    let mut h = b;
    if b > 0 {
        out.push(b'-');
    }
    let digit = |d: u64| -> u8 {
        if d < 26 {
            b'a' + d as u8
        } else {
            b'0' + (d - 26) as u8
        }
    };
    let adapt = |mut delta: u64, points: u64, first: bool| -> u64 {
        delta /= if first { DAMP } else { 2 };
        delta += delta / points;
        let mut k = 0;
        while delta > ((BASE - T_MIN) * T_MAX) / 2 {
            delta /= BASE - T_MIN;
            k += BASE;
        }
        k + (BASE - T_MIN + 1) * delta / (delta + SKEW)
    };
    let (mut n, mut delta, mut bias) = (128u64, 0u64, 72u64);
    while h < input.len() {
        let m = input.iter().copied().filter(|&c| c >= n).min().unwrap_or(n);
        delta += (m - n) * (h as u64 + 1);
        n = m;
        for &c in &input {
            if c < n {
                delta += 1;
            }
            if c == n {
                let mut q = delta;
                let mut k = BASE;
                loop {
                    let t = if k <= bias {
                        T_MIN
                    } else if k >= bias + T_MAX {
                        T_MAX
                    } else {
                        k - bias
                    };
                    if q < t {
                        break;
                    }
                    out.push(digit(t + (q - t) % (BASE - t)));
                    q = (q - t) / (BASE - t);
                    k += BASE;
                }
                out.push(digit(q));
                bias = adapt(delta, h as u64 + 1, h == b);
                delta = 0;
                h += 1;
            }
        }
        delta += 1;
        n += 1;
    }
    String::from_utf8(out).unwrap_or_default()
}

/// The ends-in-a-number checker of the standard.
fn ends_in_a_number(s: &str) -> bool {
    let mut parts: Vec<&str> = s.split('.').collect();
    if parts.last() == Some(&"") {
        if parts.len() == 1 {
            return false;
        }
        parts.pop();
    }
    let last = parts.last().copied().unwrap_or("");
    if !last.is_empty() && last.bytes().all(|c| c.is_ascii_digit()) {
        return true;
    }
    parse_ipv4_number(last).is_some()
}

/// The IPv4 number parser of the standard; the value is capped above 2^32 (any such value fails the address).
fn parse_ipv4_number(s: &str) -> Option<u64> {
    if s.is_empty() {
        return None;
    }
    let (radix, digits) = if s.len() >= 2 && (s.starts_with("0x") || s.starts_with("0X")) {
        (16, &s[2..])
    } else if s.len() >= 2 && s.starts_with('0') {
        (8, &s[1..])
    } else {
        (10, s)
    };
    let mut n: u64 = 0;
    for c in digits.chars() {
        let d = c.to_digit(radix)? as u64;
        n = (n * radix as u64 + d).min(1 << 40);
    }
    Some(n)
}

/// The IPv4 parser of the standard.
fn parse_ipv4(s: &str) -> Option<u64> {
    let mut parts: Vec<&str> = s.split('.').collect();
    if parts.last() == Some(&"") && parts.len() > 1 {
        parts.pop();
    }
    if parts.len() > 4 {
        return None;
    }
    let numbers: Vec<u64> = parts
        .iter()
        .map(|part| parse_ipv4_number(part))
        .collect::<Option<_>>()?;
    let (last, init) = numbers.split_last()?;
    if init.iter().any(|&n| n > 255) {
        return None;
    }
    if *last >= 1u64 << (8 * (5 - numbers.len())) {
        return None;
    }
    let mut address = *last;
    for (i, n) in init.iter().enumerate() {
        address += n << (8 * (3 - i));
    }
    Some(address)
}

/// The IPv6 parser of the standard.
fn parse_ipv6(input: &[char]) -> Option<[u16; 8]> {
    let mut address = [0u16; 8];
    let mut piece: usize = 0;
    let mut compress: Option<usize> = None;
    let mut p = 0;
    let at = |i: usize| input.get(i).copied();
    if at(p) == Some(':') {
        if at(p + 1) != Some(':') {
            return None;
        }
        p += 2;
        piece += 1;
        compress = Some(piece);
    }
    while at(p).is_some() {
        if piece == 8 {
            return None;
        }
        if at(p) == Some(':') {
            if compress.is_some() {
                return None;
            }
            p += 1;
            piece += 1;
            compress = Some(piece);
            continue;
        }
        let (mut value, mut length) = (0u32, 0);
        while length < 4 {
            match at(p).and_then(|c| if c.is_ascii() { c.to_digit(16) } else { None }) {
                Some(v) => {
                    value = value * 16 + v;
                    p += 1;
                    length += 1;
                }
                None => break,
            }
        }
        if at(p) == Some('.') {
            if length == 0 {
                return None;
            }
            p -= length;
            if piece > 6 {
                return None;
            }
            let mut numbers_seen = 0;
            while at(p).is_some() {
                let mut ipv4_piece: Option<u32> = None;
                if numbers_seen > 0 {
                    if at(p) == Some('.') && numbers_seen < 4 {
                        p += 1;
                    } else {
                        return None;
                    }
                }
                if !at(p).is_some_and(|c| c.is_ascii_digit()) {
                    return None;
                }
                while let Some(d) = at(p).filter(|c| c.is_ascii_digit()) {
                    let number = d.to_digit(10)?;
                    ipv4_piece = match ipv4_piece {
                        None => Some(number),
                        Some(0) => return None,
                        Some(v) => Some(v * 10 + number),
                    };
                    if ipv4_piece? > 255 {
                        return None;
                    }
                    p += 1;
                }
                address[piece] = address[piece]
                    .wrapping_mul(0x100)
                    .wrapping_add(ipv4_piece? as u16);
                numbers_seen += 1;
                if numbers_seen == 2 || numbers_seen == 4 {
                    piece += 1;
                }
            }
            if numbers_seen != 4 {
                return None;
            }
            break;
        } else if at(p) == Some(':') {
            p += 1;
            at(p)?;
        } else if at(p).is_some() {
            return None;
        }
        address[piece] = value as u16;
        piece += 1;
    }
    if let Some(compress) = compress {
        let mut swaps = piece - compress;
        piece = 7;
        while piece != 0 && swaps > 0 {
            address.swap(piece, compress + swaps - 1);
            piece -= 1;
            swaps -= 1;
        }
    } else if piece != 8 {
        return None;
    }
    Some(address)
}

/// The IPv6 serializer of the standard.
fn serialize_ipv6(address: &[u16; 8]) -> String {
    let (mut compress, mut best) = (None, 1);
    let mut i = 0;
    while i < 8 {
        if address[i] != 0 {
            i += 1;
            continue;
        }
        let mut j = i;
        while j < 8 && address[j] == 0 {
            j += 1;
        }
        if j - i > best {
            compress = Some(i);
            best = j - i;
        }
        i = j;
    }
    let mut out = String::new();
    let mut ignore0 = false;
    for (i, &piece) in address.iter().enumerate() {
        if ignore0 && piece == 0 {
            continue;
        }
        ignore0 = false;
        if compress == Some(i) {
            out.push_str(if i == 0 { "::" } else { ":" });
            ignore0 = true;
            continue;
        }
        out.push_str(&format!("{:x}", piece));
        if i != 7 {
            out.push(':');
        }
    }
    out
}
