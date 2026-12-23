// The JSON Pointers (RFC 6901) of the processor and of src/json.ts, and the percent-encoding of JavaScript that they use (encodeURI, encodeURIComponent,
// decodeURIComponent).

use super::value::{Js, JsError, Value};

const UPPER_HEX: &[u8; 16] = b"0123456789ABCDEF";

/// The code points of `s` that `keep` is false for, written as the percent-encoded bytes of their UTF-8 (upper-case hex).
fn percent_encode(s: &str, keep: impl Fn(u8) -> bool) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        if c.is_ascii() && keep(c as u8) {
            out.push(c);
        } else {
            let mut buf = [0u8; 4];
            for &b in c.encode_utf8(&mut buf).as_bytes() {
                out.push('%');
                out.push(UPPER_HEX[(b >> 4) as usize] as char);
                out.push(UPPER_HEX[(b & 0xF) as usize] as char);
            }
        }
    }
    out
}

/// `encodeURIComponent` of JavaScript.
pub(crate) fn encode_uri_component(s: &str) -> String {
    percent_encode(s, |c| {
        c.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&c)
    })
}

/// `encodeURI` of JavaScript.
pub(crate) fn encode_uri(s: &str) -> String {
    percent_encode(s, |c| {
        c.is_ascii_alphanumeric() || b"-_.!~*'();/?:@&=+$,#".contains(&c)
    })
}

fn uri_malformed() -> JsError {
    JsError::new("URI malformed")
}

/// `decodeURIComponent` of JavaScript: a `%` that does not start the escapes of the UTF-8 of one code point throws `URI malformed`.
pub(crate) fn decode_uri_component(s: &str) -> Js<String> {
    if !s.contains('%') {
        return Ok(s.to_string());
    }
    let bytes = s.as_bytes();
    let octet = |i: usize| -> Js<u8> {
        if i + 3 > bytes.len() || bytes[i] != b'%' {
            return Err(uri_malformed());
        }
        let hex = &bytes[i + 1..i + 3];
        match ((hex[0] as char).to_digit(16), (hex[1] as char).to_digit(16)) {
            (Some(high), Some(low)) => Ok((high * 16 + low) as u8),
            _ => Err(uri_malformed()),
        }
    };
    let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] != b'%' {
            out.push(bytes[i]);
            i += 1;
            continue;
        }
        let first = octet(i)?;
        i += 3;
        if first < 0x80 {
            out.push(first);
            continue;
        }
        let n = first.leading_ones() as usize;
        if n == 1 || n > 4 {
            return Err(uri_malformed());
        }
        let mut sequence = vec![first];
        for _ in 1..n {
            if i >= bytes.len() {
                return Err(uri_malformed());
            }
            let c = octet(i)?;
            if c & 0xC0 != 0x80 {
                return Err(uri_malformed());
            }
            sequence.push(c);
            i += 3;
        }
        if std::str::from_utf8(&sequence).is_err() {
            return Err(uri_malformed());
        }
        out.extend_from_slice(&sequence);
    }
    String::from_utf8(out).map_err(|_| uri_malformed())
}

/// Escapes a reference token of a JSON Pointer.
pub(crate) fn escape_pointer(token: &str) -> String {
    token.replace('~', "~0").replace('/', "~1")
}

/// The reference token of the processor in a URI fragment: escaped, then `encodeURI` with `#` encoded.
pub(crate) fn encode_pointer(token: &str) -> String {
    encode_uri(&escape_pointer(token)).replace('#', "%23")
}

/// The reference tokens of a JSON Pointer; with `uri_fragment` the tokens are percent-decoded first (`pointerTokens` of src/json.ts).
pub(crate) fn pointer_tokens(pointer: &str, uri_fragment: bool) -> Js<Vec<String>> {
    pointer
        .split('/')
        .skip(1)
        .map(|raw| {
            let raw = if uri_fragment {
                decode_uri_component(raw)?
            } else {
                raw.to_string()
            };
            Ok(raw.replace("~1", "/").replace("~0", "~"))
        })
        .collect()
}

/// The JSON Pointer of the reference tokens (`pointerOf` of src/json.ts).
pub(crate) fn pointer_of<S: AsRef<str>>(tokens: &[S]) -> String {
    let mut out = String::new();
    for t in tokens {
        out.push('/');
        out.push_str(&escape_pointer(t.as_ref()));
    }
    out
}

/// Whether `token` is a canonical index of an array (`/^(0|[1-9][0-9]*)$/`).
pub(crate) fn is_index_token(token: &str) -> bool {
    !token.is_empty()
        && !(token.len() > 1 && token.starts_with('0'))
        && token.bytes().all(|c| c.is_ascii_digit())
}

/// The value that the tokens point to in `root`; `None` when nothing is there (`valueAt` of src/json.ts).
pub(crate) fn value_at<'a, S: AsRef<str>>(root: &'a Value, tokens: &[S]) -> Option<&'a Value> {
    let mut node = root;
    for token in tokens {
        let token = token.as_ref();
        node = match node {
            // `Number(token) < node.length`: a token of more digits than an index has is beyond every array.
            Value::Array(items) if is_index_token(token) => {
                items.get(token.parse::<usize>().ok()?)?
            }
            Value::Object(o) => o.get(token)?,
            _ => return None,
        };
    }
    Some(node)
}
