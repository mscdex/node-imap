var parseBodyStructure = require('../lib/Parser').parseBodyStructure;

var assert = require('assert'),
    inspect = require('util').inspect;

[
  { source: '("TEXT" "PLAIN" ("CHARSET" "US-ASCII") NIL NIL "7BIT" 1152 23)'
            + '("TEXT" "PLAIN" ("CHARSET" "US-ASCII" "NAME" "cc.diff")'
            + ' "<960723163407.20117h@cac.washington.edu>" "Compiler diff"'
            + ' "BASE64" 4554 73)'
            + '"MIXED"',
    expected: [ { type: 'mixed' },
                [ { partID: '1',
                    type: 'text',
                    subtype: 'plain',
                    params: { charset: 'US-ASCII' },
                    id: null,
                    description: null,
                    encoding: '7BIT',
                    size: 1152,
                    lines: 23
                  }
                ],
                [ { partID: '2',
                    type: 'text',
                    subtype: 'plain',
                    params: { charset: 'US-ASCII', name: 'cc.diff' },
                    id: '<960723163407.20117h@cac.washington.edu>',
                    description: 'Compiler diff',
                    encoding: 'BASE64',
                    size: 4554,
                    lines: 73
                  }
                ]
              ],
    what: 'RFC3501 example #1'
  },
  { source: 'NIL NIL ("CHARSET" "GB2312") NIL NIL NIL 176 NIL NIL NIL',
    expected: [ { type: null,
                  params: null,
                  disposition: null,
                  language: [ 'CHARSET', 'GB2312' ],
                  location: null,
                  extensions: null
                }
              ],
    what: 'Issue 477'
  },
  { source: '"TEXT" "PLAIN" ("CHARSET" "US-ASCII") NIL NIL "7BIT" 3028 92',
    expected: [ { partID: '1',
                  type: 'text',
                  subtype: 'plain',
                  params: { charset: 'US-ASCII' },
                  id: null,
                  description: null,
                  encoding: '7BIT',
                  size: 3028,
                  lines: 92
                }
              ],
    what: 'RFC3501 example #2'
  },
  { source: '"MESSAGE" "RFC822" ("NAME" "Fw_ test.eml") NIL NIL "BASE64" 12345'
            + ' NIL ("ATTACHMENT" ("FILENAME" "Fw_ test.eml")) NIL NIL',
    expected: [ { partID: '1',
                  type: 'message',
                  subtype: 'rfc822',
                  params: { name: 'Fw_ test.eml' },
                  id: null,
                  description: null,
                  encoding: 'BASE64',
                  size: 12345,
                  md5: null,
                  disposition:
                   { type: 'ATTACHMENT',
                     params: { filename: 'Fw_ test.eml' }
                   },
                  language: null,
                  location: null
                }
              ],
    what: 'message/rfc822 sent as body-type-basic'
  },
  { source: '"MESSAGE" "RFC822" NIL NIL NIL "BASE64" 12345'
            + ' "d41d8cd98f00b204e9800998ecf8427e" ("attachment" ("filename" "a.eml"))'
            + ' ("en" "de") "http://example.com/a.eml"',
    expected: [ { partID: '1',
                  type: 'message',
                  subtype: 'rfc822',
                  params: null,
                  id: null,
                  description: null,
                  encoding: 'BASE64',
                  size: 12345,
                  md5: 'd41d8cd98f00b204e9800998ecf8427e',
                  disposition:
                   { type: 'attachment',
                     params: { filename: 'a.eml' }
                   },
                  language: [ 'en', 'de' ],
                  location: 'http://example.com/a.eml'
                }
              ],
    what: 'message/rfc822 sent as body-type-basic with md5, language and location'
  },
  { source: '"MESSAGE" "RFC822" NIL NIL NIL "BASE64" 12345 NIL NIL en',
    expected: [ { partID: '1',
                  type: 'message',
                  subtype: 'rfc822',
                  params: null,
                  id: null,
                  description: null,
                  encoding: 'BASE64',
                  size: 12345,
                  md5: null,
                  disposition: null,
                  language: [ 'en' ]
                }
              ],
    what: 'message/rfc822 sent as body-type-basic with a NIL disposition'
  },
  { source: '"MESSAGE" "RFC822" NIL NIL NIL "BASE64" 12345',
    expected: [ { partID: '1',
                  type: 'message',
                  subtype: 'rfc822',
                  params: null,
                  id: null,
                  description: null,
                  encoding: 'BASE64',
                  size: 12345
                }
              ],
    what: 'message/rfc822 sent as body-type-basic without extension fields'
  },
  { source: '("TEXT" "PLAIN" ("CHARSET" "US-ASCII") NIL NIL "7BIT" 1152 23)'
            + '("MESSAGE" "RFC822" ("NAME" "Fw_ test.eml") NIL NIL "BASE64" 12345'
            + ' NIL ("ATTACHMENT" ("FILENAME" "Fw_ test.eml")) NIL NIL)'
            + '"MIXED"',
    expected: [ { type: 'mixed' },
                [ { partID: '1',
                    type: 'text',
                    subtype: 'plain',
                    params: { charset: 'US-ASCII' },
                    id: null,
                    description: null,
                    encoding: '7BIT',
                    size: 1152,
                    lines: 23
                  }
                ],
                [ { partID: '2',
                    type: 'message',
                    subtype: 'rfc822',
                    params: { name: 'Fw_ test.eml' },
                    id: null,
                    description: null,
                    encoding: 'BASE64',
                    size: 12345,
                    md5: null,
                    disposition:
                     { type: 'ATTACHMENT',
                       params: { filename: 'Fw_ test.eml' }
                     },
                    language: null,
                    location: null
                  }
                ]
              ],
    what: 'message/rfc822 sent as body-type-basic inside a multipart'
  },
  { source: '"MESSAGE" "RFC822" NIL NIL NIL "7BIT" 100'
            + ' ("Fri, 21 Nov 1997 09:55:06 -0600" "Test message"'
            + ' (("John Doe" NIL "john" "example.com")) NIL NIL'
            + ' (("Jane Doe" NIL "jane" "example.com")) NIL NIL NIL "<id@example.com>")'
            + ' ("TEXT" "PLAIN" ("CHARSET" "US-ASCII") NIL NIL "7BIT" 10 1) 5'
            + ' NIL ("inline" NIL) NIL NIL',
    expected: [ { partID: '1',
                  type: 'message',
                  subtype: 'rfc822',
                  params: null,
                  id: null,
                  description: null,
                  encoding: '7BIT',
                  size: 100,
                  envelope:
                   { date: new Date('Fri, 21 Nov 1997 09:55:06 -0600'),
                     subject: 'Test message',
                     from: [ { name: 'John Doe',
                               mailbox: 'john',
                               host: 'example.com'
                             }
                           ],
                     sender: null,
                     replyTo: null,
                     to: [ { name: 'Jane Doe',
                             mailbox: 'jane',
                             host: 'example.com'
                           }
                         ],
                     cc: null,
                     bcc: null,
                     inReplyTo: null,
                     messageId: '<id@example.com>'
                   },
                  body: [ { partID: '1',
                            type: 'text',
                            subtype: 'plain',
                            params: { charset: 'US-ASCII' },
                            id: null,
                            description: null,
                            encoding: '7BIT',
                            size: 10,
                            lines: 1
                          }
                        ],
                  lines: 5,
                  md5: null,
                  disposition: { type: 'inline', params: null },
                  language: null,
                  location: null
                }
              ],
    what: 'message/rfc822 sent as body-type-msg'
  },
  { source: '"MESSAGE" "RFC822" NIL NIL NIL "7BIT" 100 NIL'
            + ' ("TEXT" "PLAIN" ("CHARSET" "US-ASCII") NIL NIL "7BIT" 10 1) 5'
            + ' NIL NIL NIL NIL',
    expected: [ { partID: '1',
                  type: 'message',
                  subtype: 'rfc822',
                  params: null,
                  id: null,
                  description: null,
                  encoding: '7BIT',
                  size: 100,
                  envelope: null,
                  body: [ { partID: '1',
                            type: 'text',
                            subtype: 'plain',
                            params: { charset: 'US-ASCII' },
                            id: null,
                            description: null,
                            encoding: '7BIT',
                            size: 10,
                            lines: 1
                          }
                        ],
                  lines: 5,
                  md5: null,
                  disposition: null,
                  language: null,
                  location: null
                }
              ],
    what: 'message/rfc822 sent as body-type-msg with a NIL envelope'
  },
  { source: '"MESSAGE" "RFC822" NIL NIL NIL "7BIT" 100'
            + ' (NIL NIL NIL NIL NIL NIL NIL NIL NIL NIL)'
            + ' (("TEXT" "PLAIN" NIL NIL NIL "7BIT" 10 1)'
            + '("TEXT" "HTML" NIL NIL NIL "7BIT" 20 2) "ALTERNATIVE") 30',
    expected: [ { partID: '1',
                  type: 'message',
                  subtype: 'rfc822',
                  params: null,
                  id: null,
                  description: null,
                  encoding: '7BIT',
                  size: 100,
                  envelope:
                   { date: new Date(null),
                     subject: null,
                     from: null,
                     sender: null,
                     replyTo: null,
                     to: null,
                     cc: null,
                     bcc: null,
                     inReplyTo: null,
                     messageId: null
                   },
                  body: [ { type: 'alternative' },
                          [ { partID: '1',
                              type: 'text',
                              subtype: 'plain',
                              params: null,
                              id: null,
                              description: null,
                              encoding: '7BIT',
                              size: 10,
                              lines: 1
                            }
                          ],
                          [ { partID: '2',
                              type: 'text',
                              subtype: 'html',
                              params: null,
                              id: null,
                              description: null,
                              encoding: '7BIT',
                              size: 20,
                              lines: 2
                            }
                          ]
                        ],
                  lines: 30
                }
              ],
    what: 'message/rfc822 sent as body-type-msg with a multipart body'
  },
].forEach(function(v) {
  var result;
  try {
    result = parseBodyStructure(v.source);
  } catch (e) {
    console.log(makeMsg(v.what, 'JS Exception: ' + e.stack));
    process.exitCode = 1;
    return;
  }
  assert.deepStrictEqual(result,
                   v.expected,
                   makeMsg(v.what,
                           'Result mismatch:'
                           + '\nParsed: ' + inspect(result, false, 10)
                           + '\nExpected: ' + inspect(v.expected, false, 10)
                   )
                  );
});

function makeMsg(what, msg) {
  return '[' + what + ']: ' + msg;
}