var assert = require('assert'),
    net = require('net'),
    Imap = require('../lib/Connection');

var results = [];

var CRLF = '\r\n';

var RESPONSES = [
  ['* CAPABILITY IMAP4rev1 UNSELECT IDLE NAMESPACE QUOTA CHILDREN SORT THREAD=REFERENCES',
   'A0 OK Thats all she wrote!',
   ''
  ].join(CRLF),
  ['* CAPABILITY IMAP4rev1 UNSELECT IDLE NAMESPACE QUOTA CHILDREN UIDPLUS MOVE SORT THREAD=REFERENCES',
   'A1 OK authenticated (Success)',
   ''
  ].join(CRLF),
  ['* NAMESPACE (("" "/")) NIL NIL',
   'A2 OK Success',
   ''
  ].join(CRLF),
  ['* LIST (\\Noselect) "/" "/"',
   'A3 OK Success',
   ''
  ].join(CRLF),
  ['* FLAGS (\\Answered \\Flagged \\Draft \\Deleted \\Seen)',
   '* OK [PERMANENTFLAGS ()] Flags permitted.',
   '* OK [UIDVALIDITY 2] UIDs valid.',
   '* 685 EXISTS',
   '* 0 RECENT',
   '* OK [UIDNEXT 4422] Predicted next UID.',
   'A4 OK [READ-ONLY] INBOX selected. (Success)',
   ''
  ].join(CRLF),
  ['* SEARCH 1 2 3',
   'A5 OK Success',
   ''
  ].join(CRLF),
  ['* SEARCH 1 2 3',
   'A6 OK Success',
   ''
  ].join(CRLF),
  ['* ESEARCH (TAG "A7") ALL 1:3',
   'A7 OK Success',
   ''
  ].join(CRLF),
  ['* SORT 3 1 2',
   'A8 OK Success',
   ''
  ].join(CRLF),
  ['* THREAD (1)(2 3)',
   'A9 OK Success',
   ''
  ].join(CRLF),
  ['* BYE LOGOUT Requested',
   'A10 OK good day (Success)',
   ''
  ].join(CRLF)
];
var EXPECTED = [
  'A0 CAPABILITY',
  'A1 LOGIN "foo" "bar"',
  'A2 NAMESPACE',
  'A3 LIST "" ""',
  'A4 EXAMINE "INBOX"',
  'A5 UID SEARCH ALL',
  'A6 SEARCH ALL',
  'A7 UID SEARCH RETURN () ALL',
  'A8 UID SORT (DATE) US-ASCII ALL',
  'A9 UID THREAD REFERENCES US-ASCII ALL',
  'A10 LOGOUT'
];

var exp = -1,
    res = -1;

var srv = net.createServer(function(sock) {
  sock.write('* OK asdf\r\n');
  var buf = '', lines;
  sock.on('data', function(data) {
    buf += data.toString('utf8');
    if (buf.indexOf(CRLF) > -1) {
      lines = buf.split(CRLF);
      buf = lines.pop();
      lines.forEach(function(l) {
        assert(l === EXPECTED[++exp], 'Unexpected client request: ' + l);
        assert(RESPONSES[++res], 'No response for client request: ' + l);
        sock.write(RESPONSES[res]);
      });
    }
  });
});
srv.listen(0, '127.0.0.1', function() {
  var port = srv.address().port;
  var imap = new Imap({
    user: 'foo',
    password: 'bar',
    host: '127.0.0.1',
    port: port,
    keepalive: false
  });
  imap.on('ready', function() {
    srv.close();
    imap.openBox('INBOX', true, function() {
      imap.search([], function(err, uids) {
        assert.ifError(err);
        results.push(uids);
        imap.seq.search([], function(err, seqnos) {
          assert.ifError(err);
          results.push(seqnos);
          imap.esearch([], function(err, info) {
            assert.ifError(err);
            results.push(info);
            imap.sort(['DATE'], [], function(err, uids) {
              assert.ifError(err);
              results.push(uids);
              imap.thread('references', [], function(err, threads) {
                assert.ifError(err);
                results.push(threads);
                imap.end();
              });
            });
          });
        });
      });
    });
  });
  imap.connect();
});

process.once('exit', function() {
  assert.equal(exp, EXPECTED.length - 1, 'Not all expected requests were sent');
  assert.deepEqual(results, [
    [1, 2, 3],
    [1, 2, 3],
    { all: ['1:3'] },
    [3, 1, 2],
    [[1], [2, 3]]
  ]);
});
